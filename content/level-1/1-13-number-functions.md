---
level: 1
title: Numbers, rounding and integer division
example: |
  SELECT name, price,
         round(price * 1.18, 2) AS price_with_gst,
         ceil(price / 1000)     AS thousands_band
  FROM products;
predict:
  question: "Both numbers are integers. What does Postgres return?"
  sql: |
    SELECT 7 / 2;
  kind: value
exercises:
  - prompt: |
      The invoice team adds **18% GST**. Show each product's **name** and **price including GST, rounded to whole rupees**.
    solution: |
      SELECT name, round(price * 1.18) FROM products;
    hints:
      - "Price plus 18% is price × 1.18."
      - "round(x) with no second argument rounds to a whole number."
      - "SELECT name, round(price * 1.18) AS price_with_gst FROM products;"
    explain: |
      `price * 1.18` adds 18%; `round()` with no precision rounds to 0 decimals (half away from zero for numeric).
  - prompt: |
      Finance wants **name** and **margin %** = (price − cost) ÷ price × 100, **rounded to 1 decimal place**.
    solution: |
      SELECT name, round((price - cost) / price * 100, 1) FROM products;
    hints:
      - "Reuse the formula from the Calculations lesson."
      - "round(x, 1) keeps one decimal place."
      - "SELECT name, round((price - cost) / price * 100, 1) AS margin_pct FROM products;"
    explain: |
      Compute with full precision, then round **once**, at the end. Rounding the inputs first compounds the error.
  - prompt: |
      QA wants a quick **10% sample** of orders: every order whose **id is divisible by 10**. Show **id and status**.
    solution: |
      SELECT id, status FROM orders WHERE id % 10 = 0;
    hints:
      - "% (modulo) gives the remainder after division."
      - "Divisible by 10 means the remainder is 0."
      - "WHERE id % 10 = 0"
    explain: |
      `id % 10` is the remainder of id ÷ 10: 0 for 10, 20, 30… Modulo is handy for sampling, bucketing and alternating rows.
keyidea:
  - "`round(x, n)`, `ceil(x)`, `floor(x)`, `abs(x)`, and `%` for the remainder."
  - "**integer / integer = integer** (truncated): `7 / 2 = 3`, `1 / 3 = 0`."
  - "Make one side decimal to get decimals: `7 / 2.0` or `7::numeric / 2`."
  - Round **once**, at the end. Use `numeric` (not float) for money.
reasoning:
  - kind: concept
    prompt: |
      Which type should store **money**?
    sql: "SELECT 0.1::float8 + 0.2::float8 = 0.3 AS float_ok, 0.1::numeric + 0.2::numeric = 0.3 AS numeric_ok;"
    choices:
      - text: "`float` / `double precision`"
        why: Binary floating point can't represent 0.1 exactly, so sums drift by tiny amounts and equality checks fail. Run it.
      - text: "`numeric(12,2)`"
        correct: true
        why: Exact decimal arithmetic. Rupees and paise add up exactly, which is what accounts need.
      - text: "`text`"
        why: You can't add text, and it sorts wrongly.
    takeaway: |
      Money is **numeric**, never float.
---
## Why

Invoices need GST-inclusive prices rounded to the rupee. Dashboards show percentages like *42.7%*. And a classic bug: a conversion rate computed as `orders / visits` shows **0%** for every day.

## What

| Function | Does | Example → result |
|---|---|---|
| `round(x)` / `round(x, n)` | round to 0 / n decimals | `round(2.567, 1)` → `2.6` |
| `ceil(x)` / `floor(x)` | round up / down to an integer | `ceil(2.1)` → `3` |
| `abs(x)` | absolute value | `abs(-5)` → `5` |
| `a % b` | remainder | `17 % 5` → `2` |
| `x::numeric` | convert to decimal | |

**Integer division truncates.** When both sides are integers, the result is an integer and the fraction is thrown away.

> **Mental model:** integer division answers *"how many whole boxes?"*: 7 items into boxes of 2 is 3 full boxes. If you want *"how many boxes, exactly?"*, give it a decimal.


```viz
type: steps
steps:
  - caption: "Number functions change how a value is shown or counted."
    tables: [{name: expressions, cols: [expression, result], rows: [["round(2.345, 2)", 2.35], ["ceil(4.1)", 5], ["floor(4.9)", 4], ["abs(-7)", 7]]}]
  - caption: "The classic trap: integer ÷ integer throws the remainder away. Make one side a decimal to keep it."
    tables: [{name: expressions, cols: [expression, result], rows: [["7 / 2", 3], ["7 / 2.0", 3.5], ["7::numeric / 2", 3.5]], highlight: [0]}]
```

## How

```sql
SELECT round(price * 1.18, 2) FROM products;
SELECT 7 / 2, 7 / 2.0, 7 % 2;          -- 3, 3.5, 1
```

## Gotcha

```sql
SELECT 1 / 3 * 100;          -- 0  (1/3 is integer 0, × 100 is still 0)
SELECT 1.0 / 3 * 100;        -- 33.33…
```

This shows up as *"conversion rate: 0%"* on real dashboards, when two integer counts get divided. Convert one side to `numeric` **before** dividing.
