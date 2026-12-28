---
level: 2
title: "FULL OUTER JOIN: reconciling two lists"
dataset: bank
example: |
  -- Welcome to Ledgerly. Compare completed transfers with the debit legs in the ledger.
  SELECT t.id AS transfer_id, t.amount, d.transfer_id AS debited_transfer, d.amount AS debited
  FROM (SELECT id, amount FROM transfers WHERE status = 'completed') AS t
  FULL JOIN (SELECT transfer_id, -amount AS amount FROM transactions WHERE kind = 'transfer_out') AS d
    ON d.transfer_id = t.id
  ORDER BY t.id NULLS FIRST
  LIMIT 10;
predict:
  question: "A FULL JOIN of two 1-row tables whose rows don't match returns how many rows?"
  sql: |
    SELECT *
    FROM (VALUES (1)) AS a(x)
    FULL JOIN (VALUES (2)) AS b(y) ON a.x = b.y;
  kind: rowcount
exercises:
  - prompt: |
      Audit wants the **full reconciliation**: every completed transfer **and** every `transfer_out` ledger row, matched on transfer id where possible. Columns: transfer id from `transfers`, transfer id from the ledger leg. Unmatched sides show NULL.
    solution: |
      SELECT t.id, d.transfer_id
      FROM (SELECT id FROM transfers WHERE status = 'completed') AS t
      FULL JOIN (SELECT transfer_id FROM transactions WHERE kind = 'transfer_out') AS d
        ON d.transfer_id = t.id;
    hints:
      - "Two lists: completed transfers, and debit legs. You want everything from both."
      - "Filter each side in its own derived table first, then FULL JOIN them on the transfer id."
      - "SELECT t.id, d.transfer_id FROM (SELECT id FROM transfers WHERE status = 'completed') AS t FULL JOIN (SELECT transfer_id FROM transactions WHERE kind = 'transfer_out') AS d ON d.transfer_id = t.id;"
    explain: |
      A FULL JOIN = matched pairs + left-only rows (padded with NULL) + right-only rows (padded with NULL). Filtering **inside** the derived tables matters: a WHERE on the outside would throw away the NULL-padded rows you're hunting for.
  - prompt: |
      Now only the **breaks**: rows from that reconciliation where one side is missing. Same two columns.
    solution: |
      SELECT t.id, d.transfer_id
      FROM (SELECT id FROM transfers WHERE status = 'completed') AS t
      FULL JOIN (SELECT transfer_id FROM transactions WHERE kind = 'transfer_out') AS d
        ON d.transfer_id = t.id
      WHERE t.id IS NULL OR d.transfer_id IS NULL;
    hints:
      - "A missing side shows up as NULL in that side's column."
      - "Keep rows where either id is NULL."
      - "… WHERE t.id IS NULL OR d.transfer_id IS NULL;"
    explain: |
      The break: a ledger debit for a transfer that is **not** completed. A failed transfer still took money out of someone's account.
  - prompt: |
      Do the same for the **credit** side: completed transfers vs `transfer_in` legs. Return only the breaks, same two columns.
    solution: |
      SELECT t.id, c.transfer_id
      FROM (SELECT id FROM transfers WHERE status = 'completed') AS t
      FULL JOIN (SELECT transfer_id FROM transactions WHERE kind = 'transfer_in') AS c
        ON c.transfer_id = t.id
      WHERE t.id IS NULL OR c.transfer_id IS NULL;
    hints:
      - "Same shape as before; swap the ledger side to kind = 'transfer_in'."
      - "Breaks = either side NULL."
      - "… FULL JOIN (SELECT transfer_id FROM transactions WHERE kind = 'transfer_in') AS c ON c.transfer_id = t.id WHERE t.id IS NULL OR c.transfer_id IS NULL;"
    explain: |
      This time the break is on the other side: a completed transfer whose money **left** the sender but never **arrived** at the receiver. Exactly what reconciliation exists to catch.
keyidea:
  - "`FULL [OUTER] JOIN` keeps **all rows from both sides**: matches, left-only, and right-only (NULL-padded)."
  - "It's the tool for **reconciliation**: comparing two lists that should agree."
  - "Breaks = `WHERE left.key IS NULL OR right.key IS NULL`."
  - "Filter each side **before** the join (derived table or ON), not after. A WHERE on one side's column drops the other side's orphans."
reasoning:
  - kind: bug
    prompt: |
      Reconciling transfers against transactions with a FULL JOIN, someone added `WHERE t.status = 'completed'` at the end. The transaction-only orphans disappeared. Why?
    choices:
      - text: "Orphans from the transactions side have **NULL** in every transfers column, so `t.status = 'completed'` is unknown and WHERE removes them."
        correct: true
        why: |
          Filtering one side in WHERE deletes the other side's unmatched rows, turning the FULL JOIN into a LEFT (or INNER) join. Filter each side **before** joining, in a derived table or CTE.
      - text: FULL JOIN doesn't support WHERE.
        why: It does; WHERE simply runs after the join, on its padded rows.
      - text: Status should be compared with LIKE.
        why: The comparison isn't the problem; the NULLs are.
    takeaway: |
      With outer joins, put **side-specific filters before the join**, never in the final WHERE.
video:
  why:
    - show: "Two lists that should agree"
      say: "Imagine you organise a trip, and you keep a list of who paid. Your friend keeps one too. At the end, you sit down together and compare. Who's on mine but not on yours? Who's on yours but not on mine?"
    - show: "Both directions at once"
      say: "A bank does this every month. One system says what customers asked for. Another says what money actually moved. They should agree, and somebody has to prove it. A left join only checks one direction. We need both."
  how:
    - show: "Keep everyone, from both sides"
      say: "That's a full join. Nobody gets dropped. Matches sit side by side, and anyone without a partner still appears, with blanks on the other side."
      code: |
        FROM transfers t
        FULL JOIN transactions x ON x.transfer_id = t.id
    - show: "The blanks are the findings"
      say: "And then you go straight for the blanks. Blank on the right means a transfer that never moved any money. Blank on the left means money moved that nobody asked for. Both of those deserve a phone call."
    - show: "Don't filter away the evidence"
      say: "One caution. If you then filter on a column from one side, the blank rows on that side fail the test, and your most interesting finding disappears. Filter each list before you join them."
  recap:
    - show: "For comparing, not for everyday"
      say: "You won't use this one every day. But when two systems have to match, it's exactly the right tool."
---
## Why

New dataset: **Ledgerly**, a bank ledger. Two systems record every transfer: the **transfers** table (what the customer asked for) and the **transactions** ledger (what actually moved). Every month, audit must prove they agree. A LEFT JOIN finds transfers missing from the ledger; a RIGHT JOIN finds ledger rows missing from transfers. Audit needs **both at once**.

## What

`A FULL JOIN B` keeps everything:

```viz
type: join
kind: full
on: [id, transfer_id]
left: {name: transfers, cols: [id], rows: [[1], [2], [3]]}
right: {name: ledger, cols: [transfer_id], rows: [[1], [3], [9]]}
```

## How

```sql
SELECT t.id, l.transfer_id
FROM (SELECT id FROM transfers WHERE status = 'completed') AS t
FULL JOIN (SELECT transfer_id FROM transactions WHERE kind = 'transfer_in') AS l
  ON l.transfer_id = t.id
WHERE t.id IS NULL OR l.transfer_id IS NULL;   -- only the breaks
```

## Gotcha

```sql
FROM transfers t FULL JOIN transactions x ON x.transfer_id = t.id
WHERE t.status = 'completed'      -- right-only rows have t.status = NULL, so they're gone
```

Filtering one side in `WHERE` deletes exactly the orphans from the other side, turning your FULL JOIN into a LEFT (or INNER) join. Filter each side **first**.
