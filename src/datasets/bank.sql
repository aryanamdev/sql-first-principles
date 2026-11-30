-- "Ledgerly": a small bank's ledger, 1 Jan – 30 Jun 2024. Every money movement is a row in `transactions`
-- with a SIGNED amount (+ money in, − money out), so an account's balance = sum(amount).
-- A completed transfer should produce exactly two legs (transfer_out on the sender, transfer_in on the receiver).
-- Messy on purpose: one completed transfer lost its credit leg, one failed transfer was posted anyway,
-- and one current account went overdrawn.
SET TimeZone = 'UTC';

CREATE TABLE accounts (
  id        serial PRIMARY KEY,
  holder    text NOT NULL,
  kind      text NOT NULL,              -- savings | current
  branch    text NOT NULL,
  opened_on date NOT NULL,
  closed_on date
);

CREATE TABLE transfers (
  id              serial PRIMARY KEY,
  from_account_id integer NOT NULL REFERENCES accounts(id),
  to_account_id   integer NOT NULL REFERENCES accounts(id),
  amount          numeric(12,2) NOT NULL CHECK (amount > 0),
  created_at      timestamptz NOT NULL,
  status          text NOT NULL         -- completed | failed
);

CREATE TABLE transactions (
  id          serial PRIMARY KEY,
  account_id  integer NOT NULL REFERENCES accounts(id),
  amount      numeric(12,2) NOT NULL,   -- + credit, − debit
  kind        text NOT NULL,            -- deposit | salary | withdrawal | card | fee | interest | transfer_in | transfer_out
  transfer_id integer REFERENCES transfers(id),
  posted_at   timestamptz NOT NULL
);

INSERT INTO accounts (holder, kind, branch, opened_on, closed_on)
SELECT fn || ' ' || ln,
       CASE WHEN g % 4 = 0 THEN 'current' ELSE 'savings' END,
       (ARRAY['Pune Camp','Andheri West','Koramangala','Salt Lake'])[1 + g % 4],
       date '2019-01-01' + (g * 113 % 1800),
       CASE WHEN g IN (17, 33) THEN date '2024-05-31' END
FROM generate_series(1, 40) g
CROSS JOIN LATERAL (SELECT
  (ARRAY['Meera','Akash','Fatima','Joseph','Lakshmi','Gurpreet','Ananya','Rohit','Swati','Irfan','Deepa','Karthik','Nandini'])[1 + g % 13] AS fn,
  (ARRAY['Pillai','Saxena','Sheikh','DSouza','Krishnan','Gill','Banerjee','Tiwari','Kulkarni','Qureshi','Hegde'])[1 + (g * 3) % 11] AS ln) n;

SELECT setseed(0.58);

-- Opening balance on 1 Jan.
INSERT INTO transactions (account_id, amount, kind, posted_at)
SELECT id, round((70000 + random() * 180000)::numeric, 2), 'deposit', timestamptz '2024-01-01 09:00:00+00' + id * interval '1 minute'
FROM accounts ORDER BY id;

-- Monthly salary into savings accounts on the 1st (or the 30th of the previous month for some employers).
INSERT INTO transactions (account_id, amount, kind, posted_at)
SELECT a.id, 30000 + (a.id % 7) * 8500, 'salary', m + interval '4 hours' + a.id * interval '1 minute'
FROM accounts a CROSS JOIN generate_series(timestamptz '2024-02-01', timestamptz '2024-06-01', interval '1 month') m
WHERE a.kind = 'savings' AND (a.closed_on IS NULL OR m < a.closed_on);

-- Current accounts belong to small businesses: weekly client payments.
INSERT INTO transactions (account_id, amount, kind, posted_at)
SELECT a.id, 18000 + (a.id % 5) * 4000, 'deposit', w + interval '6 hours' + a.id * interval '1 minute'
FROM accounts a CROSS JOIN generate_series(timestamptz '2024-01-05', timestamptz '2024-06-28', interval '7 days') w
WHERE a.kind = 'current';

-- Card spends and ATM withdrawals.
INSERT INTO transactions (account_id, amount, kind, posted_at)
SELECT a, -round((150 + random() * 9000)::numeric, 2),
       CASE WHEN random() < 0.75 THEN 'card' ELSE 'withdrawal' END,
       date_trunc('second', timestamptz '2024-01-02 00:00:00+00' + random() * interval '180 days')
FROM generate_series(1, 1400) g
CROSS JOIN LATERAL (SELECT 1 + floor(random() * 40)::int AS a WHERE g > 0) x
ORDER BY 4;

-- Quarterly interest on savings, monthly fee on current accounts.
INSERT INTO transactions (account_id, amount, kind, posted_at)
SELECT id, round(40000 * 0.035 / 4 + (id % 5) * 37, 2), 'interest', timestamptz '2024-03-31 23:00:00+00' FROM accounts WHERE kind = 'savings'
UNION ALL
SELECT id, round(40000 * 0.035 / 4 + (id % 5) * 41, 2), 'interest', timestamptz '2024-06-30 23:00:00+00' FROM accounts WHERE kind = 'savings' AND closed_on IS NULL
UNION ALL
SELECT a.id, -250, 'fee', m FROM accounts a
CROSS JOIN generate_series(timestamptz '2024-01-31 22:00:00+00', timestamptz '2024-06-30 22:00:00+00', interval '1 month') m WHERE a.kind = 'current';

-- Transfers between customers. ~6% fail (no ledger rows).
INSERT INTO transfers (from_account_id, to_account_id, amount, created_at, status)
SELECT f, CASE WHEN t >= f THEN t + 1 ELSE t END,
       round((500 + random() * 25000)::numeric, 0),
       date_trunc('second', timestamptz '2024-01-03 00:00:00+00' + random() * interval '175 days'),
       CASE WHEN random() < 0.06 THEN 'failed' ELSE 'completed' END
FROM generate_series(1, 300) g
CROSS JOIN LATERAL (SELECT 1 + floor(random() * 40)::int AS f, 1 + floor(random() * 39)::int AS t WHERE g > 0) x
ORDER BY 4;

INSERT INTO transactions (account_id, amount, kind, transfer_id, posted_at)
SELECT from_account_id, -amount, 'transfer_out', id, created_at FROM transfers WHERE status = 'completed'
UNION ALL
SELECT to_account_id, amount, 'transfer_in', id, created_at + interval '2 seconds' FROM transfers WHERE status = 'completed';

-- The messy bits.
DELETE FROM transactions WHERE kind = 'transfer_in' AND transfer_id = (SELECT min(id) FROM transfers WHERE status = 'completed' AND id > 150);
INSERT INTO transactions (account_id, amount, kind, transfer_id, posted_at)
SELECT from_account_id, -amount, 'transfer_out', id, created_at FROM transfers WHERE id = (SELECT min(id) FROM transfers WHERE status = 'failed');
-- Account 12 withdrew more than it had (its overdraft limit wasn't enforced).
INSERT INTO transactions (account_id, amount, kind, posted_at)
SELECT 12, -(sum(amount) + 45000), 'withdrawal', timestamptz '2024-04-18 11:42:07+00'
FROM transactions WHERE account_id = 12 AND posted_at < '2024-04-18 11:42:07+00';

SELECT setseed(0);

-- A cached balance per account: denormalised on purpose so the app can show balances without summing
-- the whole ledger. Every money movement must update it in the same transaction (Level 4).
CREATE TABLE account_balances (
  account_id integer PRIMARY KEY REFERENCES accounts(id),
  balance    numeric(12,2) NOT NULL,
  updated_at timestamptz NOT NULL
);
INSERT INTO account_balances
SELECT account_id, sum(amount), max(posted_at) FROM transactions GROUP BY account_id ORDER BY account_id;
