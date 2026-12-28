---
level: 4
title: "Concurrency: the lost update and how to prevent it"
dataset: bank
example: |
  -- Replay of a race: app servers A and B both process a withdrawal from account 5 at the same moment.
  -- Each READS the balance, subtracts in app code, then WRITES the result back.
  CREATE TEMP TABLE seen AS                                   -- t1: both read the same balance
    SELECT 'A' AS server, balance FROM account_balances WHERE account_id = 5
    UNION ALL
    SELECT 'B', balance FROM account_balances WHERE account_id = 5;
  UPDATE account_balances SET balance = (SELECT balance FROM seen WHERE server = 'A') - 1000
  WHERE account_id = 5;                                       -- t2: A writes (read - 1000)
  UPDATE account_balances SET balance = (SELECT balance FROM seen WHERE server = 'B') - 2000
  WHERE account_id = 5;                                       -- t3: B writes (read - 2000), erasing A
  SELECT (SELECT balance FROM seen LIMIT 1) AS before,
         balance AS after,
         (SELECT balance FROM seen LIMIT 1) - 3000 AS should_be
  FROM account_balances WHERE account_id = 5;
predict:
  question: "₹3,000 was withdrawn in total. By how much did the stored balance actually drop? (Answer as a negative number.)"
  sql: |
    CREATE TEMP TABLE seen AS
      SELECT 'A' AS server, balance FROM account_balances WHERE account_id = 5
      UNION ALL SELECT 'B', balance FROM account_balances WHERE account_id = 5;
    UPDATE account_balances SET balance = (SELECT balance FROM seen WHERE server = 'A') - 1000 WHERE account_id = 5;
    UPDATE account_balances SET balance = (SELECT balance FROM seen WHERE server = 'B') - 2000 WHERE account_id = 5;
    SELECT balance - (SELECT balance FROM seen LIMIT 1) FROM account_balances WHERE account_id = 5;
  kind: value
exercises:
  - prompt: |
      Process the same two withdrawals from account **5** (₹1,000 and ₹2,000) the **safe** way: two statements that can't lose each other's work, whatever order they run in.
    solution: |
      UPDATE account_balances SET balance = balance - 1000 WHERE account_id = 5;
      UPDATE account_balances SET balance = balance - 2000 WHERE account_id = 5;
    check: |
      SELECT account_id, balance FROM account_balances ORDER BY account_id
    hints:
      - "The bug: the new value was computed from a stale copy read earlier."
      - "Let the database compute from the current value inside the UPDATE itself."
      - "UPDATE account_balances SET balance = balance - 1000 WHERE account_id = 5; and the same with 2000."
    explain: |
      `SET balance = balance - 1000` reads and writes in one step, while holding a row lock. A second UPDATE on the same row waits for the first to commit, then applies to the **new** value.
  - prompt: |
      Account **21** asks to withdraw **₹40,000**, then **₹20,000**. Each withdrawal must happen **only if the balance covers it**, decided atomically (no separate SELECT). Write both.
    solution: |
      UPDATE account_balances SET balance = balance - 40000 WHERE account_id = 21 AND balance >= 40000;
      UPDATE account_balances SET balance = balance - 20000 WHERE account_id = 21 AND balance >= 20000;
    check: |
      SELECT account_id, balance FROM account_balances ORDER BY account_id
    hints:
      - "A separate 'SELECT balance, then decide' can be raced. Put the condition in the UPDATE."
      - "Add AND balance >= amount to the WHERE. If it's false, the UPDATE matches 0 rows."
      - "UPDATE account_balances SET balance = balance - 40000 WHERE account_id = 21 AND balance >= 40000; (then the same for 20000)"
    explain: |
      Account 21 has about ₹34,000: the ₹40,000 withdrawal matches **0 rows** (the app reads "0 rows updated" as "insufficient funds"), and the ₹20,000 one succeeds. The check and the write are one atomic statement.
  - prompt: |
      Charge account **7** a **₹250 fee** using the explicit-lock pattern: in one transaction, lock its balance row with `SELECT … FOR UPDATE`, insert the ledger row (kind `fee`, amount −250, posted_at `'2024-06-30 23:59+00'`), then update the cached balance.
    solution: |
      BEGIN;
      SELECT balance FROM account_balances WHERE account_id = 7 FOR UPDATE;
      INSERT INTO transactions (account_id, amount, kind, posted_at) VALUES (7, -250, 'fee', '2024-06-30 23:59+00');
      UPDATE account_balances SET balance = balance - 250 WHERE account_id = 7;
      COMMIT;
    check: |
      SELECT b.account_id, b.balance, (SELECT sum(amount) FROM transactions x WHERE x.account_id = b.account_id)
      FROM account_balances b ORDER BY b.account_id
    hints:
      - "FOR UPDATE at the end of a SELECT locks the rows it returns until the transaction ends."
      - "BEGIN; SELECT … FOR UPDATE; INSERT …; UPDATE …; COMMIT;"
      - "BEGIN; SELECT balance FROM account_balances WHERE account_id = 7 FOR UPDATE; INSERT INTO transactions (account_id, amount, kind, posted_at) VALUES (7, -250, 'fee', '2024-06-30 23:59+00'); UPDATE account_balances SET balance = balance - 250 WHERE account_id = 7; COMMIT;"
    explain: |
      `FOR UPDATE` is for when your app must **read, think, then write** (check a limit, call a fraud API). Any other transaction that tries to lock or update that row waits until you COMMIT, so nobody acts on a stale read.
keyidea:
  - "**Lost update**: two sessions read the same value, both write a result computed from it; the second silently erases the first."
  - "Fix 1: compute in the database, atomically: `SET balance = balance - 100`."
  - "Fix 2: put the guard in the write: `UPDATE … WHERE balance >= 100`, then check the row count."
  - "Fix 3: lock before you read: `SELECT … FOR UPDATE` inside a transaction."
  - "Isolation levels (READ COMMITTED default, REPEATABLE READ, SERIALIZABLE) trade concurrency for stronger guarantees; SERIALIZABLE apps must retry on serialization errors."
reasoning:
  - kind: bug
    prompt: |
      A withdrawal endpoint does: `SELECT balance` → in code, `new = balance - amount` → `UPDATE … SET balance = new`. Under load, money goes missing. What's the fix?
    choices:
      - text: "Wrap the three steps in BEGIN … COMMIT."
        why: |
          Atomic, but not isolated enough: two transactions can still both read the same old balance (READ COMMITTED) and the second write overwrites the first.
      - text: "Do it in one statement: `UPDATE … SET balance = balance - :amount WHERE id = :id AND balance >= :amount`, and check the row count."
        correct: true
        why: |
          Postgres locks the row while updating and computes from the **current** value, so concurrent withdrawals queue up instead of overwriting. The WHERE makes the balance check atomic too.
      - text: "Add a short sleep between the read and the write."
        why: "Makes the race window bigger, not smaller."
      - text: "Retry the request if the user complains."
        why: "The lost update is silent; nobody gets an error to retry."
    takeaway: |
      "Read, compute in the app, write back" is a **lost update** waiting to happen. Compute in the UPDATE itself, or lock with SELECT … FOR UPDATE.
video:
  why:
    - show: "Two taps at the same time"
      say: "There's fifty thousand in an account. A customer taps withdraw on her phone, and at the same second, on her laptop. Both ask, how much is there? Both hear, fifty thousand. Both take some out. And both write down their own answer."
    - show: "The second one wins"
      say: "Whoever writes last, wins. The first withdrawal is simply forgotten. The bank handed out money twice, and recorded it once. Nobody wrote bad code, exactly. Each half looks perfectly fine on its own."
  how:
    - show: "Don't calculate it yourself"
      say: "The safest fix is also the shortest. Don't read the balance, do the maths in your app, and write it back. Tell the database what to do. Take away five hundred, but only if there's enough. It does that in one move."
      code: |
        UPDATE account_balances SET balance = balance - 500
        WHERE account_id = 1 AND balance >= 500;
    - show: "Or take the key with you"
      say: "Sometimes you really do have to look first and think. Then lock the row while you do. It's like a changing room. You go in, you lock the door, and the next person waits a moment."
      code: |
        SELECT balance FROM account_balances
        WHERE account_id = 1 FOR UPDATE;
    - show: "Your tests won't catch it"
      say: "And you'll never see this on your own laptop, because you only tap one button at a time. It shows up on your busiest day, with real people's money. So you have to spot it by reading."
  recap:
    - show: "Read, think, write"
      say: "Look for that shape in your code. Read a value, think about it, write it back. Any time you see it, ask what happens if two people do it at once."
---
## Why

Ledgerly's mobile app and its web app both let a customer withdraw. One evening a customer taps "withdraw" on both at once. Each server reads ₹50,000, subtracts its amount and writes the result back. The bank paid out twice but recorded once. Transactions alone don't prevent this: each server's transaction was perfectly atomic. The bug lives **between** transactions.

## What

The timeline of a **lost update**:

```viz
type: timeline
lanes: [Server A, Server B]
value: stored balance
steps:
  - {lane: 0, text: "reads 50,000", value: 50000}
  - {lane: 1, text: "reads 50,000", value: 50000}
  - {lane: 0, text: "writes 50,000 − 1,000", value: 49000}
  - {lane: 1, text: "writes 50,000 − 2,000 (erases A's withdrawal)", value: 48000, bad: true}
```

*This app's in-browser Postgres has a single connection, so the example **replays** that interleaving step by step. On a real server it happens with two connections and no warning.*

Three standard fixes:

1. **Atomic update**: `SET balance = balance - 1000`. Postgres locks the row, so a concurrent UPDATE waits and then applies to the fresh value.
2. **Conditional update**: `… WHERE balance >= 1000`. The check and the change are one step; 0 rows updated means "refused".
3. **Pessimistic lock**: `SELECT … FOR UPDATE` in a transaction, when the decision needs app logic between read and write.

**Isolation levels** decide what a transaction may see of others' concurrent work:

| Level | Guarantees | Cost |
|---|---|---|
| READ COMMITTED (default) | never see uncommitted data | each statement sees a fresh snapshot |
| REPEATABLE READ | whole transaction sees one snapshot | conflicting writes raise errors |
| SERIALIZABLE | result equals some one-at-a-time order | you must retry on serialization failure |

## How

```sql
-- Safe withdrawal: atomic, guarded, and the app checks the row count.
UPDATE account_balances
SET balance = balance - 1000
WHERE account_id = 5 AND balance >= 1000
RETURNING balance;   -- 0 rows returned = insufficient funds
```

## Gotcha

The bug is invisible in testing, because tests run one request at a time. Any code shaped *"SELECT a value → compute in the app → UPDATE with the result"* has this race. Search your codebase for that shape.
