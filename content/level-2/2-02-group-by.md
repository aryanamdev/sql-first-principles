---
level: 2
title: "GROUP BY: one answer per bucket"
example: |
  SELECT status, count(*) AS orders
  FROM orders
  GROUP BY status
  ORDER BY orders DESC;
predict:
  question: "How many rows will this return? (Hint: how many different categories are there, and is \"no category\" one of them?)"
  sql: |
    SELECT category, count(*) FROM products GROUP BY category;
  kind: rowcount
exercises:
  - prompt: |
      The payments team wants, **per payment method**: the method, the **number of payments**, and the **total amount**.
    solution: |
      SELECT method, count(*), sum(amount) FROM payments GROUP BY method;
    hints:
      - "One output row per method → method is your bucket."
      - "GROUP BY method, then count(*) and sum(amount) are computed per bucket."
      - "SELECT method, count(*), sum(amount) FROM payments GROUP BY method;"
    explain: |
      `GROUP BY method` sorts payments into one bucket per method. `count(*)` and `sum(amount)` then run **inside each bucket**.
  - prompt: |
      Merchandising asks: *"For each product category, how many products do we have and how many units in stock in total? Biggest stock first."* Columns: category, product count, total stock.
    solution: |
      SELECT category, count(*), sum(stock)
      FROM products
      GROUP BY category
      ORDER BY sum(stock) DESC;
    ordered: true
    hints:
      - "Bucket by category; two aggregates per bucket."
      - "ORDER BY can sort by an aggregate, or by its alias."
      - "SELECT category, count(*), sum(stock) FROM products GROUP BY category ORDER BY sum(stock) DESC;"
    explain: |
      `ORDER BY` runs after grouping, so it can sort the buckets by their aggregate. Notice the `NULL` category: NULLs are put **together in one bucket**.
  - prompt: |
      Marketing wants coupon usage **among delivered orders only**: per `coupon_code`, how many delivered orders used it. Include the bucket of orders with **no** coupon too.
    solution: |
      SELECT coupon_code, count(*)
      FROM orders
      WHERE status = 'delivered'
      GROUP BY coupon_code;
    hints:
      - "Filter rows first (WHERE), then bucket."
      - "WHERE status = 'delivered' … GROUP BY coupon_code"
      - "SELECT coupon_code, count(*) FROM orders WHERE status = 'delivered' GROUP BY coupon_code;"
    explain: |
      Execution order: `FROM → WHERE → GROUP BY → SELECT`. `WHERE` throws away non-delivered orders **before** the buckets are formed. The no-coupon orders form a NULL bucket automatically.
keyidea:
  - "**GROUP BY** = sort rows into buckets by a column's value; aggregates then squash **each bucket** into one row."
  - "One output row per distinct value of the GROUP BY columns. NULLs share one bucket."
  - "Every selected column must be **grouped** or **aggregated**, otherwise which row's value would Postgres show?"
  - "Order: FROM → WHERE → **GROUP BY** → SELECT → ORDER BY → LIMIT."
---
## Why

Last lesson gave us **one** number for the whole table. But the ops manager's real question is *"how many orders **per status**?"* Running five separate `WHERE status = …` queries works for five statuses; it doesn't work for 200 customers or 365 days. We need **one aggregate per group**, in one query.

## What

`GROUP BY col` sorts rows into **buckets**, one per distinct value of `col`. Then every aggregate runs **once per bucket**.

Row matching, step by step:

| orders (before) | → bucket | → after `count(*)` |
|---|---|---|
| 1 · delivered | delivered: 1, 3, 4 | delivered · 3 |
| 2 · cancelled | cancelled: 2 | cancelled · 1 |
| 3 · delivered | | |
| 4 · delivered | | |

> **Mental model:** GROUP BY collapses rows into buckets, then aggregates squash each bucket into one value. The output has **one row per bucket**.

## How

```sql
SELECT status, count(*)
FROM orders
WHERE ordered_at >= '2024-07-01'   -- 1. pick rows
GROUP BY status                    -- 2. bucket them
ORDER BY count(*) DESC;            -- 3. sort the buckets
```

You can group by several columns (`GROUP BY status, coupon_code`): each unique **combination** is one bucket.

## Gotcha

```sql
SELECT status, customer_id, count(*) FROM orders GROUP BY status;   -- ERROR
```

The `delivered` bucket holds hundreds of orders from different customers. Which `customer_id` should that one output row show? Postgres refuses to guess: *column must appear in the GROUP BY clause or be used in an aggregate function*.

Rule: every column in `SELECT` is either **in GROUP BY** or **inside an aggregate**.
