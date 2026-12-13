-- "Paywise": a UPI payment gateway for Indian merchants, 1 Jan – 31 Mar 2024. The company in the second job simulation.
-- Deterministic and messy like real payments data:
--   * a checkout can take several attempts (a failed UPI payment is often retried within a minute or two)
--   * Ganga Bank went down on Tuesday 20 Feb, 7–10 pm India time
--   * the standard plan's fee went up from 1.50% to 2.00% on 15 Feb, and some small merchants quietly left
--   * a fraud ring of brand-new payers hit one electronics merchant in March, within hours of creating their accounts
--   * a merchant that joined on 28 March has only two payments, both disputed
--   * "Cashback Tuesday" (20 Feb evening) brought a burst of extra checkouts
--   * a few wholesale payments at kirana stores are 100x a normal one
--   * all timestamps are stored in UTC; the business runs on India time
SET TimeZone = 'UTC';

CREATE TABLE banks (
  code text PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE pricing (
  plan           text NOT NULL,          -- standard | pro
  effective_from date NOT NULL,
  mdr_bps        integer NOT NULL,       -- fee in basis points of the amount (150 = 1.50%)
  PRIMARY KEY (plan, effective_from)
);

CREATE TABLE merchants (
  id           serial PRIMARY KEY,
  name         text NOT NULL,
  category     text NOT NULL,            -- Kirana | Restaurant | Electronics | Pharmacy | Fashion | Travel
  city         text NOT NULL,
  plan         text NOT NULL,            -- standard | pro
  onboarded_on date NOT NULL
);

CREATE TABLE payers (
  id         serial PRIMARY KEY,
  vpa        text NOT NULL UNIQUE,       -- UPI id, e.g. name.123@ganga
  bank_code  text NOT NULL REFERENCES banks(code),
  created_at timestamptz NOT NULL        -- when the payer first linked their account
);

CREATE TABLE payments (
  id           serial PRIMARY KEY,
  checkout_id  integer NOT NULL,         -- one checkout = one customer trying to pay; may have several attempts
  attempt      integer NOT NULL,         -- 1, 2, 3 …
  merchant_id  integer NOT NULL REFERENCES merchants(id),
  payer_id     integer NOT NULL REFERENCES payers(id),
  amount       numeric(10,2) NOT NULL,   -- rupees
  created_at   timestamptz NOT NULL,     -- UTC
  status       text NOT NULL,            -- success | failed
  failure_code text                      -- BANK_DOWN | TIMEOUT | WRONG_PIN | INSUFFICIENT_FUNDS (NULL on success)
);

CREATE TABLE chargebacks (
  id         serial PRIMARY KEY,
  payment_id integer NOT NULL REFERENCES payments(id),
  amount     numeric(10,2) NOT NULL,
  reason     text NOT NULL,              -- fraud | not_received | duplicate
  raised_at  timestamptz NOT NULL
);

INSERT INTO banks VALUES
  ('ganga', 'Ganga Bank'), ('kaveri', 'Kaveri Bank'), ('sahyadri', 'Sahyadri Bank'), ('deccan', 'Deccan Bank'), ('indus', 'Indus Valley Bank');

INSERT INTO pricing VALUES ('standard', '2023-01-01', 150), ('standard', '2024-02-15', 200), ('pro', '2023-01-01', 120);

-- 60 merchants. Merchant 1 is a big supermarket chain; merchant 7 is the electronics store the fraud ring hits;
-- merchant 60 joined on 28 March.
INSERT INTO merchants (name, category, city, plan, onboarded_on)
SELECT CASE g WHEN 1 THEN 'FreshMart Supermarkets' WHEN 7 THEN 'GadgetHub Electronics' WHEN 60 THEN 'Urban Threads'
         ELSE (ARRAY['Shree','Sai','New','Royal','Lucky','Krishna','Om','Star','Balaji','Metro','City','Green'])[1 + g % 12] || ' '
              || (ARRAY['General Store','Kitchen','Digital','Medicals','Fashions','Travels'])[1 + g % 6] END,
       CASE g WHEN 1 THEN 'Kirana' WHEN 7 THEN 'Electronics' WHEN 60 THEN 'Fashion'
         ELSE (ARRAY['Kirana','Restaurant','Electronics','Pharmacy','Fashion','Travel'])[1 + g % 6] END,
       (ARRAY['Bangalore','Mumbai','Delhi','Pune'])[1 + (g * 7) % 4],
       CASE WHEN g IN (1, 7) OR g % 4 = 0 THEN 'pro' ELSE 'standard' END,
       CASE WHEN g = 60 THEN date '2024-03-28' ELSE date '2023-01-15' + (g * 13 % 300) END
FROM generate_series(1, 60) g;

-- 3,000 everyday payers, plus 40 fraud-ring payers created in March.
INSERT INTO payers (vpa, bank_code, created_at)
SELECT lower((ARRAY['amit','priya','rahul','sneha','vikas','anjali','rohit','pooja','arjun','neha','kiran','divya'])[1 + g % 12]) || '.' || g || '@' || b.code,
       b.code,
       timestamptz '2021-06-01 00:00:00+00' + (g * 7919 % 900) * interval '1 day'
FROM generate_series(1, 3000) g
CROSS JOIN LATERAL (SELECT code FROM banks ORDER BY code OFFSET (g * 3) % 5 LIMIT 1) b;
INSERT INTO payers (vpa, bank_code, created_at)
SELECT 'user' || (90000 + g) || '@' || (ARRAY['kaveri','deccan'])[1 + g % 2],
       (ARRAY['kaveri','deccan'])[1 + g % 2],
       timestamptz '2024-03-04 20:00:00+00' + (g * 9) * interval '1 hour'
FROM generate_series(1, 40) g;

SELECT setseed(0.31);

-- Checkouts: ~9,000 customers trying to pay, mostly in the day and evening (India time).
CREATE TEMP TABLE checkouts AS
SELECT g AS checkout_id, m.id AS merchant_id, p.id AS payer_id, t.at,
       round(CASE m.category
         WHEN 'Kirana'      THEN CASE WHEN random() < 0.012 THEN 40000 + random() * 160000 ELSE 40 + random() * 900 END
         WHEN 'Restaurant'  THEN 150 + random() * 2200
         WHEN 'Electronics' THEN 800 + random() * 30000
         WHEN 'Pharmacy'    THEN 60 + random() * 1500
         WHEN 'Fashion'     THEN 400 + random() * 4500
         ELSE 600 + random() * 14000 END::numeric, 2) AS amount
FROM generate_series(1, 9000) g
CROSS JOIN LATERAL (SELECT date_trunc('second', timestamptz '2024-01-01 00:00:00+00' + floor(random() * 91) * interval '1 day'
                      + ((CASE WHEN random() < 0.5 THEN 17 + random() * 5 ELSE 8 + random() * 15 END) - 5.5) * interval '1 hour') AS at
                    WHERE g > 0) t
CROSS JOIN LATERAL (SELECT id, category FROM merchants
                    WHERE id < 60 AND g > 0
                      -- small standard merchants that left after the fee rise stop taking payments from 22 Feb
                      AND NOT (plan = 'standard' AND id % 3 = 0 AND t.at >= '2024-02-22')
                      AND NOT (id % 11 = 0 AND t.at >= '2024-03-05')
                    ORDER BY CASE WHEN id = 1 THEN random() * 0.08 ELSE random() END LIMIT 1) m
CROSS JOIN LATERAL (SELECT id FROM payers WHERE id <= 3000 AND g > 0 ORDER BY random() LIMIT 1) p
WHERE t.at >= '2024-01-01' AND t.at < '2024-04-01';

-- "Cashback Tuesday" (20 Feb, 5–11 pm India time): a promo brought 400 extra checkouts.
INSERT INTO checkouts (checkout_id, merchant_id, payer_id, at, amount)
SELECT 20000 + g, m.id, p.id, timestamptz '2024-02-20 11:30:00+00' + (g * 53 % 21600) * interval '1 second', round((80 + random() * 1800)::numeric, 2)
FROM generate_series(1, 400) g
CROSS JOIN LATERAL (SELECT id FROM merchants WHERE category IN ('Kirana', 'Restaurant', 'Pharmacy') AND id < 60 AND NOT (plan = 'standard' AND id % 3 = 0) AND g > 0 ORDER BY random() LIMIT 1) m
CROSS JOIN LATERAL (SELECT id FROM payers WHERE id <= 3000 AND g > 0 ORDER BY random() LIMIT 1) p;

-- The fraud ring: each new payer makes one or two big late-night payments at GadgetHub (merchant 7).
INSERT INTO checkouts (checkout_id, merchant_id, payer_id, at, amount)
SELECT 9000 + row_number() OVER (), 7, p.id,
       p.created_at + interval '6 hours' + k * interval '40 minutes',
       round((24000 + (p.id * 37 % 50) * 900)::numeric, 2)
FROM payers p CROSS JOIN generate_series(1, 2) k
WHERE p.id > 3000 AND (k = 1 OR p.id % 2 = 0);

-- Urban Threads (merchant 60) joined on 28 March: two payments.
INSERT INTO checkouts VALUES (9100, 60, 12, '2024-03-29 07:30:00+00', 2199.00), (9101, 60, 451, '2024-03-30 12:10:00+00', 1499.00);

-- Attempt 1 for every checkout. Normal failure rate ~7%; Ganga Bank was down 20 Feb 19:00–22:00 IST.
INSERT INTO payments (checkout_id, attempt, merchant_id, payer_id, amount, created_at, status, failure_code)
SELECT c.checkout_id, 1, c.merchant_id, c.payer_id, c.amount, c.at, f.status, f.code
FROM checkouts c
JOIN payers p ON p.id = c.payer_id
CROSS JOIN LATERAL (SELECT
    CASE WHEN p.bank_code = 'ganga' AND (c.at AT TIME ZONE 'Asia/Kolkata') >= '2024-02-20 19:00'
              AND (c.at AT TIME ZONE 'Asia/Kolkata') < '2024-02-20 22:00' AND random() < 0.75 THEN 'BANK_DOWN'
         WHEN c.checkout_id IN (9100, 9101) THEN NULL
         WHEN random() < 0.07 THEN (ARRAY['TIMEOUT','WRONG_PIN','INSUFFICIENT_FUNDS','TIMEOUT'])[1 + floor(random() * 4)::int]
    END AS code WHERE c.checkout_id > 0) x
CROSS JOIN LATERAL (SELECT CASE WHEN x.code IS NULL THEN 'success' ELSE 'failed' END AS status, x.code WHERE c.checkout_id > 0) f
ORDER BY c.at;

-- Retries: most failed checkouts are retried within two minutes; retries usually work (not while the bank is down).
INSERT INTO payments (checkout_id, attempt, merchant_id, payer_id, amount, created_at, status, failure_code)
SELECT p.checkout_id, 2, p.merchant_id, p.payer_id, p.amount, p.created_at + r.secs * interval '1 second',
       CASE WHEN r.code IS NULL THEN 'success' ELSE 'failed' END, r.code
FROM payments p
CROSS JOIN LATERAL (SELECT 30 + floor(random() * 90)::int AS secs,
                           CASE WHEN p.failure_code = 'BANK_DOWN' AND random() < 0.8 THEN 'BANK_DOWN'
                                WHEN random() < 0.12 THEN 'TIMEOUT' END AS code
                    WHERE p.id > 0) r
WHERE p.attempt = 1 AND p.status = 'failed' AND p.failure_code <> 'INSUFFICIENT_FUNDS' AND random() < 0.7;

-- Chargebacks: about 1 in 250 successful payments everywhere; most of the fraud ring's payments in late March.
INSERT INTO chargebacks (payment_id, amount, reason, raised_at)
SELECT id, amount, (ARRAY['not_received','duplicate','fraud'])[1 + id % 3], created_at + (3 + id % 20) * interval '1 day'
FROM payments WHERE status = 'success' AND id % 250 = 7 AND payer_id <= 3000;
INSERT INTO chargebacks (payment_id, amount, reason, raised_at)
SELECT id, amount, 'fraud', created_at + (8 + id % 6) * interval '1 day'
FROM payments WHERE status = 'success' AND payer_id > 3000 AND id % 5 <> 0;
INSERT INTO chargebacks (payment_id, amount, reason, raised_at)
SELECT id, amount, 'not_received', created_at + interval '1 day' FROM payments WHERE checkout_id IN (9100, 9101);

DROP TABLE checkouts;
SELECT setseed(0);
