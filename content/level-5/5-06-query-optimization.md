---
level: 5
title: "Query optimization: rewriting for speed"
example: |
  -- A correlated subquery in SELECT runs once per customer row.
  EXPLAIN ANALYZE
  SELECT c.id, c.name,
         (SELECT count(*) FROM orders o WHERE o.customer_id = c.id) AS orders
  FROM customers c;
predict:
  question: "Wrapping a column in a function stops Postgres from using a plain index on it. Will this plan contain the word 'Index'? (true/false)"
  sql: |
    SELECT grader.plan('SELECT * FROM orders WHERE date_trunc(''month'', ordered_at) = ''2024-03-01''') LIKE '%Index%';
  kind: value
exercises:
  - prompt: |
      Rewrite the example's per-row subquery as a **single join + GROUP BY** (same result: every customer with their order count, 0 for none). Columns: id, name, orders.
    solution: |
      SELECT c.id, c.name, count(o.id)
      FROM customers c
      LEFT JOIN orders o ON o.customer_id = c.id
      GROUP BY c.id, c.name;
    hints:
      - "Instead of asking orders 201 times, join once and count per customer."
      - "LEFT JOIN keeps customers with no orders; count(o.id) gives them 0."
      - "SELECT c.id, c.name, count(o.id) FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.id, c.name;"
    explain: |
      Compare `EXPLAIN ANALYZE` for both: the subquery version runs a SubPlan per customer (201 scans of orders); the join version is one hash join and one aggregate. Postgres can't always rewrite this for you.
  - prompt: |
      This report is slow because it can't use an index on `ordered_at`:

      ```sql
      SELECT id, ordered_at FROM orders
      WHERE extract(year FROM ordered_at) = 2024 AND extract(month FROM ordered_at) = 3;
      ```
      Rewrite it so the condition compares the **bare column** to a range (same rows).
    solution: |
      SELECT id, ordered_at FROM orders
      WHERE ordered_at >= '2024-03-01' AND ordered_at < '2024-04-01';
    hints:
      - "An index on ordered_at is sorted by ordered_at, not by extract(month FROM ordered_at)."
      - "Turn \"in March 2024\" into a half-open range on the raw column."
      - "SELECT id, ordered_at FROM orders WHERE ordered_at >= '2024-03-01' AND ordered_at < '2024-04-01';"
    explain: |
      A condition is **sargable** (Search ARGument-able) when the indexed column stands alone on one side. Same rows, but now an index on `ordered_at` can jump straight to 1 March.
  - prompt: |
      Marketing searches coupons case-insensitively: `WHERE lower(coupon_code) = 'diwali20'`. You can't change their query. Make it **use an index**.
    solution: |
      CREATE INDEX orders_coupon_lower_idx ON orders (lower(coupon_code));
    check: |
      SELECT grader.plan($$SELECT * FROM orders WHERE lower(coupon_code) = 'diwali20'$$) LIKE '%Index%'
    hints:
      - "A plain index on coupon_code is sorted by the raw value, so it can't answer lower(coupon_code) = …"
      - "Index the expression itself."
      - "CREATE INDEX orders_coupon_lower_idx ON orders (lower(coupon_code));"
    explain: |
      An **expression index** stores `lower(coupon_code)` sorted, so the planner can use it whenever a query uses exactly that expression. The alternative is fixing the data (store codes in one case) so plain equality works.
keyidea:
  - "Measure first: `EXPLAIN ANALYZE`. Optimise the step with the biggest actual time, not the one you suspect."
  - "Replace per-row subqueries in SELECT with one JOIN + GROUP BY (or a pre-aggregated CTE)."
  - "Keep conditions **sargable**: `col >= a AND col < b`, not `f(col) = x`. Or index the expression."
  - "Aggregate before joining, filter as early as possible, select only needed columns."
  - "`NOT EXISTS` over `NOT IN`; `UNION ALL` over `UNION` unless you need de-duplication."
reasoning:
  - kind: fast
    prompt: |
      Both queries list every customer with their number of orders. Which scales better, and why?
    choices:
      - text: "`SELECT c.id, (SELECT count(*) FROM orders o WHERE o.customer_id = c.id) FROM customers c`"
        sql: "EXPLAIN SELECT c.id, (SELECT count(*) FROM orders o WHERE o.customer_id = c.id) FROM customers c;"
        why: |
          The subquery runs **once per customer** (a SubPlan in the plan). With a million customers, that's a million lookups.
      - text: "`SELECT c.id, count(o.id) FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.id`"
        sql: "EXPLAIN SELECT c.id, count(o.id) FROM customers c LEFT JOIN orders o ON o.customer_id = c.id GROUP BY c.id;"
        correct: true
        why: |
          One pass over each table: a hash join, then one aggregate. Same answer, and the work grows linearly with the data. Run both EXPLAINs and compare the plans.
    takeaway: |
      A subquery in SELECT that refers to the outer row runs per row. Rewrite as **JOIN + GROUP BY** (or aggregate in a CTE first).
video:
  why:
    - show: "Fine today, terrible next year"
      say: "Your report runs in a blink. Everybody's happy. Then the company grows, and a year later that same report takes five minutes, and falls over in the middle of a meeting. You didn't change anything. The data did."
    - show: "Make it do less"
      say: "People imagine there's some secret setting. There isn't. Fast queries are fast because they do less work. So the only question is, what is it doing that it doesn't have to?"
  how:
    - show: "Ask it once, not a thousand times"
      say: "The big one is a little subquery that runs again for every row. It's like going to the shop a thousand times, for one egg each time. Go once, buy a thousand eggs. Work it out once for everyone, and then join."
    - show: "Throw things out early"
      say: "Next, filter before you join, not after. Why carry a million rows up the stairs, just to throw most of them out of the window when you get there?"
    - show: "Leave the column alone"
      say: "And don't wrap a column in a function if you want to use its index. Rather than asking whether the year of this date is twenty twenty four, ask whether the date falls between the first of January and the next one."
  recap:
    - show: "Right first, then fast"
      say: "And get it right before you make it fast. Keep the slow version. Compare the results. A quick query with a different answer isn't an improvement. It's a bug with good manners."
---
## Why

A report that takes 300 ms on ShopKart's 1,500 orders takes 5 minutes on 50 million. Nobody notices until it's in production and timing out. Optimization isn't magic flags; it's recognising a handful of shapes that force the database to do far more work than the question needs, and rewriting them.

## What

The usual suspects, and their rewrites:

| Slow shape | Why | Rewrite |
|---|---|---|
| `(SELECT … WHERE x.id = t.id)` in SELECT | runs once per outer row | JOIN + GROUP BY |
| `WHERE f(col) = …` | index on col unusable | range on bare col, or expression index |
| join two child tables, then aggregate | fan-out multiplies rows | aggregate each first |
| `NOT IN (subquery)` | NULL trap and poor plans | `NOT EXISTS` |
| `SELECT *` from wide tables | reads and ships unneeded data | name the columns |

Then **verify** with EXPLAIN ANALYZE: did actual time drop? Did Seq Scans on big tables become index scans?


```viz
type: steps
steps:
  - caption: "A subquery in SELECT runs once per outer row: 3 customers, 3 separate scans of orders."
    say: "Here the little query runs again for every customer. Three customers, three trips through the whole orders table."
    tables:
      - {name: customers, cols: [id, name], rows: [[1, Diya], [2, Vivaan], [3, Ananya]], highlight: [0, 1, 2]}
      - {name: orders, cols: [id, customer_id], rows: [[10, 1], [11, 3], [12, 1], [13, 2]], highlight: [0, 1, 2, 3]}
  - caption: "LEFT JOIN + GROUP BY reads orders once, matches everything in one pass, and counts per customer. Same answer, far less work."
    say: "And here we go through the orders once, and count for everybody at the same time. Same answer. A fraction of the work."
    tables: [{name: result, cols: [id, name, orders], rows: [[1, Diya, 2], [2, Vivaan, 1], [3, Ananya, 1]], highlight: [0, 1, 2]}]
```

## How

```sql
EXPLAIN ANALYZE
SELECT c.id, count(o.id)
FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
GROUP BY c.id;
```

## Gotcha

Optimise **after** the result is right, and compare results before and after: a "faster" rewrite that changed the answer (an INNER JOIN that dropped zero-order customers) is a bug, not an optimisation. The grader here checks exactly that: same rows, new shape.
