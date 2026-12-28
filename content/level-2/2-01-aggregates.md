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
reasoning:
  - kind: concept
    prompt: |
      In a ride-hailing app, trips have a `fare`; cancelled trips have **NULL** fare. A dashboard shows `avg(fare)`. A colleague says "it's wrong, cancelled trips should count as 0." When is each version right?
    choices:
      - text: "`avg(fare)` answers *average fare of trips that were paid*; `avg(coalesce(fare, 0))` answers *average revenue per trip request*. Both can be right; they're different questions."
        correct: true
        why: |
          `avg` ignores NULLs, so it divides by the number of **paid** trips. `coalesce(fare, 0)` turns unpaid trips into zeros, dividing by **all** requests. Pick the one that matches the business question, and label it.
      - text: "`avg(fare)` is always right; NULLs should never be replaced."
        why: "Replacing NULL is fine when NULL genuinely means zero for the question being asked (no revenue from a cancelled trip)."
      - text: "`avg(coalesce(fare, 0))` is always right; NULLs are bugs."
        why: "Here NULL is meaningful (no fare was charged). Turning it into 0 changes the meaning, which is only right for some questions."
      - text: "They return the same number."
        why: "They differ whenever there are NULLs, because the denominators differ."
    takeaway: |
      Before aggregating a nullable column, decide what **unknown** means for this question: excluded (`avg(x)`) or zero (`avg(coalesce(x, 0))`).
video:
  why:
    - show: "She doesn't want fifteen hundred rows"
      say: "The CEO walks past your desk and asks, how many orders do we have? You're not going to hand her a list. She wants one number, and she wants it before the lift arrives."
  how:
    - show: "Many rows in, one row out"
      say: "So we need something that squashes. Count, sum, average, smallest, biggest. Each one takes a whole pile of rows, and presses them down into a single answer."
      code: |
        SELECT count(*), avg(price) FROM products;
    - show: "Counting people, or counting emails?"
      say: "Now here's a subtle one. Count star counts rows. Count email counts only the rows that have an email. So if eleven customers never gave you one, those two numbers will differ by eleven. Neither is wrong. They're answers to different questions."
    - show: "Averages skip the blanks"
      say: "Average does the same thing. It ignores nulls completely. Think of a class where three students were absent for the test. Do you average over everyone, or only those who wrote it? The database picks the second one. Make sure that's what you meant."
  recap:
    - show: "Say the question precisely"
      say: "So before you count anything, finish this sentence. I'm counting how many, what, exactly? If you can finish it clearly, the query almost writes itself."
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
    say: "Four trips go in. One was cancelled, so it doesn't have a fare."
    tables: [{name: trips, cols: [id, fare], rows: [[1, 180], [2, 240], [3, null], [4, 300]]}]
  - caption: "Each aggregate squashes all of them into ONE value. count(*) counts rows; count(fare), sum and avg skip the NULL."
    say: "And each function presses them into one answer. The count sees four rows. The average only looks at the three that have a fare."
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
