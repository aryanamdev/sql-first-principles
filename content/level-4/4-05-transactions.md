---
level: 4
title: "Transactions: all or nothing"
dataset: bank
example: |
  -- Transactions let you try changes and undo them.
  BEGIN;
  UPDATE account_balances SET balance = balance - 5000 WHERE account_id = 1;
  UPDATE account_balances SET balance = balance + 5000 WHERE account_id = 2;
  ROLLBACK;   -- change your mind: both updates vanish
  SELECT account_id, balance FROM account_balances WHERE account_id IN (1, 2);
predict:
  question: "The UPDATE ran, then ROLLBACK. Is account 1's balance now 0? (true / false)"
  sql: |
    BEGIN;
    UPDATE account_balances SET balance = 0 WHERE account_id = 1;
    ROLLBACK;
    SELECT balance = 0 FROM account_balances WHERE account_id = 1;
  kind: value
exercises:
  - prompt: |
      Move **₹5,000 from account 3 to account 4**, atomically. One transaction must:

      1. insert a `transfers` row (status `completed`, created_at `'2024-06-30 12:00+00'`),
      2. insert the two ledger rows in `transactions` (`transfer_out` −5000 on 3, `transfer_in` +5000 on 4, both with that transfer's id and the same timestamp),
      3. update both cached balances in `account_balances`.
    solution: |
      BEGIN;
      INSERT INTO transfers (from_account_id, to_account_id, amount, created_at, status)
      VALUES (3, 4, 5000, '2024-06-30 12:00+00', 'completed');
      INSERT INTO transactions (account_id, amount, kind, transfer_id, posted_at) VALUES
        (3, -5000, 'transfer_out', currval('transfers_id_seq'), '2024-06-30 12:00+00'),
        (4,  5000, 'transfer_in',  currval('transfers_id_seq'), '2024-06-30 12:00+00');
      UPDATE account_balances SET balance = balance - 5000 WHERE account_id = 3;
      UPDATE account_balances SET balance = balance + 5000 WHERE account_id = 4;
      COMMIT;
    check: |
      SELECT b.account_id, b.balance,
             (SELECT sum(amount) FROM transactions x WHERE x.account_id = b.account_id) AS ledger,
             (SELECT count(*) FROM transactions x WHERE x.transfer_id = (SELECT max(id) FROM transfers)) AS legs
      FROM account_balances b
      WHERE b.account_id IN (3, 4)
      ORDER BY b.account_id
    hints:
      - "Wrap all five statements between BEGIN; and COMMIT;"
      - "The ledger rows need the new transfer's id: currval('transfers_id_seq') returns the id just generated in this session (or use INSERT … RETURNING in a CTE)."
      - "BEGIN; INSERT INTO transfers …; INSERT INTO transactions … VALUES (3, -5000, 'transfer_out', currval('transfers_id_seq'), …), (4, 5000, 'transfer_in', currval('transfers_id_seq'), …); UPDATE account_balances … ; UPDATE account_balances … ; COMMIT;"
    explain: |
      The check confirms the books balance: each cached balance equals its ledger sum, and the new transfer has exactly two legs. If any statement had failed, the transaction would have left **nothing** half-done.
  - prompt: |
      Audit found a **failed** transfer that still debited the sender (one `transfer_out` row). In one transaction, **delete that ledger row** and **correct the sender's cached balance** so cache and ledger agree again.
    solution: |
      BEGIN;
      UPDATE account_balances b
      SET balance = b.balance - x.amount
      FROM transactions x JOIN transfers t ON t.id = x.transfer_id
      WHERE t.status = 'failed' AND x.account_id = b.account_id;
      DELETE FROM transactions x USING transfers t
      WHERE t.id = x.transfer_id AND t.status = 'failed';
      COMMIT;
    check: |
      SELECT (SELECT count(*) FROM transactions x JOIN transfers t ON t.id = x.transfer_id WHERE t.status = 'failed') AS bad_legs,
             (SELECT count(*) FROM account_balances b
               WHERE b.balance <> (SELECT sum(amount) FROM transactions x WHERE x.account_id = b.account_id)) AS out_of_sync
    hints:
      - "Find it first: transactions joined to transfers where the transfer's status is 'failed'."
      - "The leg's amount is negative, so removing it means balance - amount (subtracting a negative adds it back). Update the cache before deleting the row you need."
      - "UPDATE account_balances b SET balance = b.balance - x.amount FROM transactions x JOIN transfers t ON t.id = x.transfer_id WHERE t.status = 'failed' AND x.account_id = b.account_id; DELETE FROM transactions x USING transfers t WHERE …;"
    explain: |
      `UPDATE … FROM` and `DELETE … USING` join other tables into a write. Order matters inside the transaction: the UPDATE reads the leg that the DELETE removes.
  - prompt: |
      Audit also found a **completed** transfer whose **credit leg is missing** (the money left the sender but never arrived). In one transaction, insert the missing `transfer_in` row (amount, receiver, transfer_id and posted_at = the transfer's `created_at`) and update the receiver's cached balance.
    solution: |
      BEGIN;
      INSERT INTO transactions (account_id, amount, kind, transfer_id, posted_at)
      SELECT t.to_account_id, t.amount, 'transfer_in', t.id, t.created_at
      FROM transfers t
      WHERE t.status = 'completed'
        AND NOT EXISTS (SELECT 1 FROM transactions x WHERE x.transfer_id = t.id AND x.kind = 'transfer_in');
      UPDATE account_balances b
      SET balance = (SELECT sum(amount) FROM transactions x WHERE x.account_id = b.account_id);
      COMMIT;
    check: |
      SELECT (SELECT count(*) FROM transfers t WHERE t.status = 'completed'
                AND (SELECT count(*) FROM transactions x WHERE x.transfer_id = t.id) <> 2) AS broken,
             (SELECT count(*) FROM account_balances b
               WHERE b.balance <> (SELECT sum(amount) FROM transactions x WHERE x.account_id = b.account_id)) AS out_of_sync
    hints:
      - "INSERT … SELECT from transfers, with NOT EXISTS to find the completed transfer that has no transfer_in leg."
      - "For the cache, you can either add the amount to that receiver, or simply recompute every balance from the ledger."
      - "INSERT INTO transactions (…) SELECT t.to_account_id, t.amount, 'transfer_in', t.id, t.created_at FROM transfers t WHERE t.status = 'completed' AND NOT EXISTS (…); UPDATE account_balances b SET balance = (SELECT sum(amount) FROM transactions x WHERE x.account_id = b.account_id);"
    explain: |
      Recomputing the cache from the ledger is the bulletproof repair: the ledger is the source of truth, the cache is derived from it.
keyidea:
  - "A **transaction** groups statements so they all happen, or none do: `BEGIN; … COMMIT;` (or `ROLLBACK;` to undo)."
  - "**ACID**: Atomic (all or nothing), Consistent (constraints hold), Isolated (others don't see half-done work), Durable (committed = survives a crash)."
  - "Any error inside a transaction aborts it; nothing partial is saved."
  - "Every statement outside BEGIN is its own tiny transaction (autocommit)."
  - "Keep transactions short: they hold locks until COMMIT."
reasoning:
  - kind: concept
    prompt: |
      A transfer debits account A and credits account B. Which steps **must** be in one transaction?
    choices:
      - text: Only the debit; the credit can happen later.
        why: If the app crashes in between, money vanishes.
      - text: "The debit, the credit and the transfer record, together. Either all happen or none do."
        correct: true
        why: |
          A transaction is an all-or-nothing unit. The rule: anything that must never be seen half-done belongs inside it.
      - text: Everything the app does that day, in one big transaction.
        why: Huge transactions hold locks for ages and block others. Keep them as small as the invariant allows.
    takeaway: |
      A transaction should cover **exactly one invariant**: everything that must never be half-done, and nothing more.
video:
  why:
    - show: "The money that vanished"
      say: "You send your friend five hundred rupees. The bank takes it out of your account. And right then, before it reaches hers, the power goes. Where's the money? It's not with you. It's not with her."
    - show: "Two steps that must be one"
      say: "The trouble is that a transfer is really two changes. And between any two changes, something can go wrong. We need a way to say, these two belong together. Do both, or do neither."
  how:
    - show: "Begin, then commit"
      say: "That's a transaction. Say begin, make your changes, and say commit. Until commit, nobody else sees any of it. And if anything breaks on the way, it's as if you never started."
      code: |
        BEGIN;
        UPDATE account_balances SET balance = balance - 500 WHERE account_id = 1;
        UPDATE account_balances SET balance = balance + 500 WHERE account_id = 2;
        COMMIT;
    - show: "Changed your mind? Roll back"
      say: "If you spot a problem before the end, say rollback, and everything goes back to how it was. It's undo, but for a bank."
    - show: "What it doesn't protect you from"
      say: "Be clear about one thing, though. This protects you from half finished work. It doesn't protect you from two people doing the same thing at the same moment. That's a different problem, and it's next."
  recap:
    - show: "What belongs together?"
      say: "So whenever you're writing more than one change, ask: if we stopped halfway, would that be a mess? If yes, wrap them up together."
---
## Why

A transfer is at least two writes: take money from A, give it to B. If the server crashes **between** them, money vanishes. That's exactly the broken transfer you found with a FULL JOIN in Level 2. "Run the second statement and hope" isn't a strategy for a bank. We need a guarantee: **both or neither**.

## What

A **transaction** is a group of statements that succeed or fail as one unit.

```
BEGIN;
  debit A          ✓
  credit B         ✗ error (or crash, or power cut)
→ Postgres undoes the debit automatically. Nobody ever saw it.
```

```viz
type: timeline
lanes: [Your transaction, Postgres]
value: "A's balance"
steps:
  - {lane: 0, text: "BEGIN", value: 50000}
  - {lane: 0, text: "debit A: −5,000", value: 45000}
  - {lane: 0, text: "credit B fails (error)", value: 45000, bad: true}
  - {lane: 1, text: "ROLLBACK: every change in the transaction is undone", value: 50000}
```

| Command | Meaning |
|---|---|
| `BEGIN;` | start a group |
| `COMMIT;` | make every change permanent and visible to others |
| `ROLLBACK;` | throw every change away |

Inside a transaction you see your own changes; other connections don't, until COMMIT.

> **Mental model:** a transaction is a draft. You can write many edits into it; COMMIT publishes them all at once, ROLLBACK shreds the draft.

*In this app, each lesson run is already inside a hidden transaction that's rolled back, and your BEGIN/COMMIT/ROLLBACK become savepoints inside it. They behave the same, and the dataset stays safe.*

## How

```sql
BEGIN;
UPDATE account_balances SET balance = balance - 5000 WHERE account_id = 3;
UPDATE account_balances SET balance = balance + 5000 WHERE account_id = 4;
COMMIT;
```

## Gotcha

A transaction protects **atomicity**, not **logic**. If your code reads a balance, then decides, then writes, two transactions running at the same moment can still both pass the check: the classic double-spend. Preventing that is about **isolation and locking**, the next lesson.
