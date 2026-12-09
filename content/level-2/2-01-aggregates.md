---
level: 2
title: "Aggregates: squashing many rows into one"
example: |
  SELECT count(*)      AS customers,
         count(email)  AS with_email,
         min(signup_date) AS first_signup,
         max(signup_date) AS last_signup
  FROM customers;
predict:
  question: "`count(*)` counts rows. `count(email)` counts… what exactly? Predict the value."
  sql: |
    SELECT count(email) FROM customers;
  kind: value
exercises:
  - prompt: |
      The CEO asks: *"How many orders did we get in 2024, and when were the **first** and **last** ones placed?"* Return **3 columns**: the count, the earliest `ordered_at`, the latest `ordered_at`.
    solution: |
      SELECT count(*), min(ordered_at), max(ordered_at) FROM orders;
    hints:
      - "Three aggregates in one SELECT, no WHERE needed: the table only holds 2024."
      - "count(*) for rows; min() and max() work on timestamps too."
      - "SELECT count(*), min(ordered_at), max(ordered_at) FROM orders;"
    explain: |
      Each aggregate squashes the **whole table** into one value, so the answer is exactly one row. `min`/`max` work on anything that can be sorted: numbers, text, dates, timestamps.
  - prompt: |
      Finance wants the **average product price**, rounded to 2 decimals, plus the **cheapest** and **most expensive** price.
    solution: |
      SELECT round(avg(price), 2), min(price), max(price) FROM products;
    hints:
      - "avg() gives the mean. Wrap it to control decimals."
      - "round(value, 2) from Level 1 works on an aggregate's result too."
      - "SELECT round(avg(price), 2), min(price), max(price) FROM products;"
    explain: |
      You can nest a normal function around an aggregate: `round(avg(price), 2)`. The aggregate runs first, then `round` tidies its single result.
  - prompt: |
      The warehouse asks: *"Across all order lines, how many **units** have we sold, and what's the **gross revenue** (quantity × unit price)?"* Two columns.
    solution: |
      SELECT sum(quantity), sum(quantity * unit_price) FROM order_items;
    hints:
      - "The units live in order_items.quantity."
      - "sum() can add up an expression, not just a column."
      - "SELECT sum(quantity), sum(quantity * unit_price) FROM order_items;"
    explain: |
      `sum(quantity * unit_price)` computes the line total **for each row**, then adds them all up. That's different from `sum(quantity) * sum(unit_price)`, which is meaningless.
keyidea:
  - "An **aggregate** squashes many rows into **one value**: `count`, `sum`, `avg`, `min`, `max`."
  - "`count(*)` counts rows. `count(col)` counts rows where col is **not NULL**. `count(DISTINCT col)` counts different values."
  - "`sum`/`avg`/`min`/`max` **ignore NULLs**: `avg` divides by the non-NULL count."
  - "Aggregates run after `WHERE`: filter first, then squash."
---
## Why

The CEO doesn't want 1,500 order rows. She wants **one number**: "how many orders?" Scrolling and counting by hand is impossible, and the question "what's our average price?" needs every row combined. We need a way to **squash many rows into one answer**.

## What

An **aggregate function** takes a whole column of values and returns **one** value.

| Function | Returns |
|---|---|
| `count(*)` | number of rows |
| `count(col)` | number of rows where `col` is not NULL |
| `count(DISTINCT col)` | number of different non-NULL values |
| `sum(col)` | total |
| `avg(col)` | mean |
| `min(col)` / `max(col)` | smallest / largest |

> **Mental model:** pour every row into a funnel; one value drips out the bottom.

```viz
type: steps
steps:
  - caption: "Four trips go into the funnel. One was cancelled, so its fare is NULL."
    tables: [{name: trips, cols: [id, fare], rows: [[1, 180], [2, 240], [3, null], [4, 300]]}]
  - caption: "Each aggregate squashes all of them into ONE value. count(*) counts rows; count(fare), sum and avg skip the NULL."
    tables:
      - {name: trips, cols: [id, fare], rows: [[1, 180], [2, 240], [3, null], [4, 300]], dim: [0, 1, 2, 3]}
      - {name: result, cols: ["count(*)", "count(fare)", "sum(fare)", "avg(fare)"], rows: [[4, 3, 720, 240]]}
```

Where does it fit in the execution order?

`FROM → WHERE → `**aggregate**` → SELECT → ORDER BY → LIMIT`

So `WHERE` decides **which rows** go into the funnel.

## How

```sql
SELECT count(*), avg(price)
FROM products
WHERE category = 'Fashion';   -- only Fashion rows go into the funnel
```

Without `GROUP BY` (next lesson), an aggregate query returns **exactly one row**, even if `WHERE` matches nothing (`count` is then 0, `sum` is NULL).

## Gotcha

`count(*)` and `count(column)` are **different questions**:

- `count(*)` = how many rows?
- `count(email)` = how many rows **have** an email?

On ShopKart they differ by the customers with no email. Same for `avg`: `avg(x)` divides by the number of **non-NULL** x, not the number of rows. If NULL should count as 0, say so: `avg(coalesce(x, 0))` (COALESCE is coming in this level).
