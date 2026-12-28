---
level: 3
title: "Deduplication: finding and removing repeats"
example: |
  -- Which orders were paid more than once?
  SELECT order_id, count(*) AS payments, min(paid_at), max(paid_at)
  FROM payments
  GROUP BY order_id
  HAVING count(*) > 1;
predict:
  question: "Customer 201 re-registered with customer 5's email. Some customers have NULL emails. How many groups does this return?"
  sql: |
    SELECT email, count(*)
    FROM customers
    GROUP BY email
    HAVING count(*) > 1;
  kind: rowcount
exercises:
  - prompt: |
      Finance wants the **double-charged orders**: order_id and number of payment rows, for orders with more than one payment.
    solution: |
      SELECT order_id, count(*)
      FROM payments
      GROUP BY order_id
      HAVING count(*) > 1;
    hints:
      - "Duplicates = a key that appears more than once."
      - "GROUP BY the key, keep groups with count(*) > 1."
      - "SELECT order_id, count(*) FROM payments GROUP BY order_id HAVING count(*) > 1;"
    explain: |
      Step one of any dedup: **define the key** that should be unique (here, one payment per order) and find where it isn't.
  - prompt: |
      Build a **clean payments list**: one row per order, keeping the **earliest** payment (ties: lowest payment id). Columns: payment id, order_id, amount.
    solution: |
      WITH ranked AS (
        SELECT id, order_id, amount,
               row_number() OVER (PARTITION BY order_id ORDER BY paid_at, id) AS n
        FROM payments
      )
      SELECT id, order_id, amount FROM ranked WHERE n = 1;
    hints:
      - "Number the payments inside each order, earliest first."
      - "row_number() OVER (PARTITION BY order_id ORDER BY paid_at, id), then keep n = 1."
      - "WITH ranked AS (SELECT id, order_id, amount, row_number() OVER (PARTITION BY order_id ORDER BY paid_at, id) AS n FROM payments) SELECT id, order_id, amount FROM ranked WHERE n = 1;"
    explain: |
      The general dedup pattern: **partition by the key, order by which copy wins, keep #1**. Swap the ORDER BY to keep the latest, the largest, or the most complete row.
  - prompt: |
      Support wants **each customer's most recent order**: customer_id, order id, ordered_at. Use Postgres's `DISTINCT ON`.
    solution: |
      SELECT DISTINCT ON (customer_id) customer_id, id, ordered_at
      FROM orders
      ORDER BY customer_id, ordered_at DESC;
    hints:
      - "DISTINCT ON (key) keeps the first row of each key group, according to ORDER BY."
      - "ORDER BY must start with the DISTINCT ON column, then say which row is 'first'."
      - "SELECT DISTINCT ON (customer_id) customer_id, id, ordered_at FROM orders ORDER BY customer_id, ordered_at DESC;"
    explain: |
      `DISTINCT ON` is a Postgres shortcut for the row_number pattern when you only need #1. It's shorter, but it isn't standard SQL, and it can't do "top 3".
keyidea:
  - "First **define the key** that should be unique. Find violations with `GROUP BY key HAVING count(*) > 1`."
  - "Keep one copy per key: `row_number() OVER (PARTITION BY key ORDER BY <which wins>)`, keep n = 1."
  - "Postgres shortcut: `SELECT DISTINCT ON (key) … ORDER BY key, <which wins>`."
  - "`SELECT DISTINCT` only removes rows that are identical in **every** column: useless when duplicates differ by a timestamp or id."
  - "Fix the source too: a UNIQUE constraint (Level 4) stops duplicates from being written."
reasoning:
  - kind: better
    prompt: |
      A payment glitch charged some orders twice: same order and amount, but different `id` and a `paid_at` one second apart. How do you list **one payment per order**?
    choices:
      - text: "`SELECT DISTINCT * FROM payments`"
        why: |
          DISTINCT removes rows identical in **every** column. The duplicates have different ids and timestamps, so nothing is removed.
      - text: "`row_number() OVER (PARTITION BY order_id ORDER BY paid_at, id)` and keep `n = 1`"
        correct: true
        sql: |
          WITH r AS (SELECT *, row_number() OVER (PARTITION BY order_id ORDER BY paid_at, id) AS n FROM payments)
          SELECT count(*) FROM r WHERE n = 1;
        why: |
          Define the key (order_id), decide which copy wins (earliest), keep #1. Works whatever the other columns look like.
      - text: "`GROUP BY order_id` with `max(id)`"
        why: "Gets one id per order but loses the other columns unless you join back. It also keeps the latest copy, when finance usually wants the original."
    takeaway: |
      Dedupe = **define the key, choose the survivor, keep #1**. DISTINCT only helps when rows are identical in every column.
video:
  why:
    - show: "Charged twice, one second apart"
      say: "A customer calls. She's been charged twice for one order. You look, and there they are. Two payments, same order, same amount, one second apart. And she isn't the only one."
    - show: "Distinct can't help you"
      say: "So, distinct, right? It doesn't work. Each payment has its own id, and its own time. To the computer, no two rows are the same. To you, they obviously are. So first you have to tell it what same means."
  how:
    - show: "Decide what makes them the same"
      say: "Say it in words. Same order, same amount, within a minute. That's a decision about the business, not about SQL, and it's worth checking with someone."
    - show: "Number the copies"
      say: "Then use the trick you already know. Put the copies in one group, number them from oldest to newest, and keep number one. Everything else is a repeat."
      code: |
        row_number() OVER (
          PARTITION BY order_id, amount
          ORDER BY paid_at, id) AS copy
    - show: "Look before you delete"
      say: "And please, before you delete anything, run it as a select. Count them. Look at ten with your own eyes. Deleting is the one thing you can't argue your way out of later."
  recap:
    - show: "Clean it, then stop it"
      say: "And once it's clean, ask how they got in. If nothing's stopping them, they'll be back next week."
---
## Why

A payment gateway glitch charged some ShopKart orders **twice**, one second apart. Customer 5 signed up again as customer 201. Ratings in ZipRide were saved twice. Real data is full of duplicates, and every one of them inflates a count or a revenue number. `SELECT DISTINCT` doesn't help: the duplicate payments have different ids and timestamps, so no two rows are identical.

## What

Deduplication has three steps:

1. **Define the key**: what should be unique? One payment per order. One account per email.
2. **Find the violations**: `GROUP BY key HAVING count(*) > 1`.
3. **Pick a survivor per key**: number the copies and keep #1.

| payment | order | paid_at | row_number (PARTITION BY order ORDER BY paid_at, id) |
|---|---|---|---|
| 501 | 97 | 10:03:00 | 1 ✓ keep |
| 1171 | 97 | 10:03:01 | 2 ✗ duplicate |
| 502 | 98 | 11:20:00 | 1 ✓ keep |

```viz
type: window
partition: order_id
order: paid_at
func: row_number
as: "n"
table:
  name: payments
  cols: [id, order_id, paid_at]
  rows: [[501, 97, "10:03:00"], [1171, 97, "10:03:01"], [502, 98, "11:20:00"], [503, 99, "11:45:10"]]
```

## How

```sql
WITH ranked AS (
  SELECT *, row_number() OVER (PARTITION BY order_id ORDER BY paid_at, id) AS n
  FROM payments
)
SELECT * FROM ranked WHERE n = 1;     -- survivors
-- … WHERE n > 1 lists the copies to delete or refund
```

## Gotcha

`GROUP BY email HAVING count(*) > 1` also reports the **NULL group**: all customers without an email land in one bucket and look like duplicates of each other. They aren't; they're unknown. Add `WHERE email IS NOT NULL`. And normalise before comparing: `lower(trim(email))`, or `Asha@x.com` and `asha@x.com ` slip through as different people.
