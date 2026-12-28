---
level: 4
title: "Capstone: hardening Ledgerly for launch"
dataset: bank
capstone: true
example: |
  -- Explore first: the ledger, the cache, and how they relate.
  SELECT b.account_id, b.balance, sum(x.amount) AS ledger_sum
  FROM account_balances b
  JOIN transactions x ON x.account_id = b.account_id
  GROUP BY b.account_id, b.balance
  ORDER BY b.account_id
  LIMIT 5;
exercises:
  - prompt: |
      **Risk team:** *"Make it impossible for a cached balance to go negative, and impossible to post a ledger row with a kind we don't know."* Allowed kinds: `deposit`, `salary`, `withdrawal`, `card`, `fee`, `interest`, `transfer_in`, `transfer_out`.
    solution: |
      ALTER TABLE account_balances ADD CONSTRAINT balance_not_negative CHECK (balance >= 0);
      ALTER TABLE transactions ADD CONSTRAINT known_kind
        CHECK (kind IN ('deposit', 'salary', 'withdrawal', 'card', 'fee', 'interest', 'transfer_in', 'transfer_out'));
    check: |
      SELECT grader.fails('UPDATE account_balances SET balance = -1 WHERE account_id = 1'),
             grader.fails($$INSERT INTO transactions (account_id, amount, kind, posted_at) VALUES (1, 5, 'bonus', now())$$),
             grader.fails($$INSERT INTO transactions (account_id, amount, kind, posted_at) VALUES (1, 5, 'deposit', now())$$),
             grader.fails('UPDATE account_balances SET balance = 0 WHERE account_id = 1')
    explain: |
      - Two CHECK constraints. The grader confirms bad writes fail **and** good ones still succeed.
  - prompt: |
      **Operations:** *"Charge the monthly ₹250 fee to every **current** account, posted at `'2024-06-30 23:30+00'`. Ledger and cache must change together."*
    solution: |
      BEGIN;
      INSERT INTO transactions (account_id, amount, kind, posted_at)
      SELECT id, -250, 'fee', '2024-06-30 23:30+00' FROM accounts WHERE kind = 'current';
      UPDATE account_balances b SET balance = balance - 250
      FROM accounts a WHERE a.id = b.account_id AND a.kind = 'current';
      COMMIT;
    check: |
      SELECT (SELECT count(*) FROM transactions WHERE kind = 'fee' AND posted_at = '2024-06-30 23:30+00'),
             (SELECT count(*) FROM account_balances b
               WHERE b.balance <> (SELECT sum(amount) FROM transactions x WHERE x.account_id = b.account_id))
    explain: |
      - INSERT … SELECT posts one fee per current account; UPDATE … FROM adjusts exactly those caches.
      - One transaction, so a failure halfway leaves neither change behind.
  - prompt: |
      **Mobile team:** *"The app's statement screen runs this on every open. Make it fast."*

      ```sql
      SELECT * FROM transactions WHERE account_id = 7 ORDER BY posted_at DESC LIMIT 20;
      ```
    solution: |
      CREATE INDEX transactions_account_posted_idx ON transactions (account_id, posted_at);
    check: |
      SELECT grader.plan('SELECT * FROM transactions WHERE account_id = 7 ORDER BY posted_at DESC LIMIT 20') LIKE '%Index Scan%transactions_%'
    explain: |
      - Equality column first, sort column second: Postgres jumps to account 7 and reads its rows already in time order (backwards for DESC), stopping after 20. No sort step at all.
  - prompt: |
      **Support team:** *"We need a view called `account_statement` with columns account_id, posted_at, kind, amount and balance (the running balance after each row, in posting order, ties by transaction id)."*
    solution: |
      CREATE VIEW account_statement AS
        SELECT account_id, posted_at, kind, amount,
               sum(amount) OVER (PARTITION BY account_id ORDER BY posted_at, id) AS balance
        FROM transactions;
    check: |
      SELECT account_id, posted_at, kind, amount, balance FROM account_statement WHERE account_id IN (7, 12)
    explain: |
      - A running total (Level 3) saved as a view (Level 4): support reads a statement with one simple SELECT, and it's always current.
keyidea:
  - "Constraints first: make bad states impossible, then write code."
  - "Every write that touches two places (ledger + cache) goes in one transaction."
  - "Index for the query you actually run: equality columns, then the sort column."
  - "Views give complex logic a simple, shared name."
reasoning:
  - kind: tool
    prompt: |
      The risk team says a cached balance must **never** go negative. Where should that rule live?
    choices:
      - text: In the app code, before each update.
        why: |
          Every app, script and admin console must remember the check, and two concurrent withdrawals can both pass it. One path forgets, and the rule is broken.
      - text: "In the database: `CHECK (balance >= 0)` on the table."
        correct: true
        why: The database enforces it on every write from every client, atomically. A violating update fails and rolls back.
      - text: In a nightly report that flags negative balances.
        why: That detects the damage after it's done; it doesn't prevent it.
    takeaway: |
      Rules that must **always** hold belong in **constraints**, where no client can skip them.
video:
  why:
    - show: "The app launches next week"
      say: "Ledgerly's mobile app goes live next week. Real people, real money. And today, four teams have sent you their worries. This isn't about finding answers any more. It's about making sure bad things can't happen."
  how:
    - show: "Try to break it"
      say: "So think like someone who's having a bad day. What if I send a negative amount? What if I press it twice? What if I press it at the same time as someone else? For each one, ask yourself what stops it."
    - show: "Don't lock out the good ones"
      say: "But a rule that blocks everything isn't safe, it's just broken. So test both sides. The bad write has to fail. And the good one still has to go through."
  recap:
    - show: "Let the database hold the line"
      say: "When you finish, imagine you're on holiday, and somebody new writes the next bit of code. If your rules still protect the money, you did it right."
---
## The scenario

Ledgerly launches its mobile app next week. Four teams sent requirements to harden the database. No hints: everything you need is in Level 4. Every run is rolled back, so try, check, and try again.


```viz
type: pipeline
title: "how to approach each request"
cols: [stage, what you do]
intro: "Hardening Ledgerly for launch: no hints, so use the same four moves on every request."
steps:
  - ["Constrain", "Write what must never be true as a CHECK"]
  - ["Transact", "Tables that must agree change in one transaction"]
  - ["Index", "Read the WHERE and ORDER BY: that is your index"]
  - ["Share", "Wrap complex logic in a view"]
```

## How to approach each request

1. **Constraints**: what must never be true? Write it as a CHECK.
2. **Writes**: which tables must stay in agreement? Change them in one transaction.
3. **Speed**: read the query's WHERE and ORDER BY; that's your index.
4. **Sharing**: wrap the logic in a view so nobody re-implements it.

## Gotcha

Each request is checked by **behaviour**: bad writes must fail, good writes must still work, plans must use your index, and the ledger and cache must agree. A solution that "looks right" but over-restricts (rejecting valid kinds) or forgets the cache fails, just like it would in production.
