---
level: 5
title: "Interview problems: classic patterns"
example: |
  -- Classic: the Nth highest value. dense_rank handles ties.
  WITH r AS (
    SELECT DISTINCT price, dense_rank() OVER (ORDER BY price DESC) AS rnk FROM products
  )
  SELECT price, rnk FROM r WHERE rnk <= 3 ORDER BY rnk;
predict:
  question: "What's the 2nd highest product price at ShopKart?"
  sql: |
    SELECT price FROM (SELECT price, dense_rank() OVER (ORDER BY price DESC) AS r FROM products) x WHERE r = 2 LIMIT 1;
  kind: value
exercises:
  - prompt: |
      *"Find the **third highest distinct product price**."* One value.
    solution: |
      SELECT DISTINCT price
      FROM (SELECT price, dense_rank() OVER (ORDER BY price DESC) AS r FROM products) x
      WHERE r = 3;
    hints:
      - "\"Distinct\" price: ties share a rank and don't skip numbers."
      - "dense_rank() OVER (ORDER BY price DESC), keep rank 3."
      - "SELECT DISTINCT price FROM (SELECT price, dense_rank() OVER (ORDER BY price DESC) AS r FROM products) x WHERE r = 3;"
    explain: |
      `ORDER BY price DESC LIMIT 1 OFFSET 2` breaks when the top prices tie. dense_rank is the robust answer interviewers look for.
  - prompt: |
      *"Which customers placed orders in at least **4 consecutive calendar months**?"* Return customer_id.
    solution: |
      WITH months AS (
        SELECT DISTINCT customer_id,
               extract(year FROM ordered_at) * 12 + extract(month FROM ordered_at) AS m
        FROM orders
      ),
      grouped AS (
        SELECT customer_id, m - row_number() OVER (PARTITION BY customer_id ORDER BY m) AS grp
        FROM months
      )
      SELECT DISTINCT customer_id
      FROM grouped
      GROUP BY customer_id, grp
      HAVING count(*) >= 4;
    hints:
      - "This is gaps-and-islands on months. Turn each month into an integer so consecutive months differ by 1."
      - "year * 12 + month; then m - row_number() is constant within a streak."
      - "… grouped AS (SELECT customer_id, m - row_number() OVER (PARTITION BY customer_id ORDER BY m) AS grp FROM months) SELECT DISTINCT customer_id FROM grouped GROUP BY customer_id, grp HAVING count(*) >= 4;"
    explain: |
      Many interview "streak" problems are this exact trick: dedupe to one row per unit, convert to consecutive integers, subtract row_number, group.
  - prompt: |
      *"What's the **median order value** of delivered orders?"* (Order value = sum of its items' quantity × unit_price.) Rounded to 2 decimals.
    solution: |
      WITH totals AS (
        SELECT o.id, sum(i.quantity * i.unit_price) AS value
        FROM orders o JOIN order_items i ON i.order_id = o.id
        WHERE o.status = 'delivered'
        GROUP BY o.id
      )
      SELECT round((percentile_cont(0.5) WITHIN GROUP (ORDER BY value))::numeric, 2) FROM totals;
    hints:
      - "First one value per order, then the median of those values."
      - "percentile_cont(0.5) WITHIN GROUP (ORDER BY value)"
      - "WITH totals AS (… GROUP BY o.id) SELECT round((percentile_cont(0.5) WITHIN GROUP (ORDER BY value))::numeric, 2) FROM totals;"
    explain: |
      The median of an aggregate needs two levels: aggregate per order, then the percentile over orders.
  - prompt: |
      *"For each category, the **best-selling product by units**, ties included."* Columns: category, product name, units.
    solution: |
      WITH units AS (
        SELECT p.category, p.name, sum(i.quantity) AS units
        FROM order_items i JOIN products p ON p.id = i.product_id
        GROUP BY p.id, p.category, p.name
      ),
      ranked AS (
        SELECT *, rank() OVER (PARTITION BY category ORDER BY units DESC) AS r FROM units
      )
      SELECT category, name, units FROM ranked WHERE r = 1;
    hints:
      - "Units per product first; then rank within each category."
      - "\"Ties included\" means rank(), and keep rank 1."
      - "… ranked AS (SELECT *, rank() OVER (PARTITION BY category ORDER BY units DESC) AS r FROM units) SELECT category, name, units FROM ranked WHERE r = 1;"
    explain: |
      Top-N per group with ties: aggregate, rank with PARTITION BY, filter outside. The NULL category forms its own partition.
keyidea:
  - "Nth highest: `dense_rank() = N` (robust to ties), not `LIMIT 1 OFFSET N-1`."
  - "Streaks: dedupe → consecutive integers → `value - row_number()` → group."
  - "Median: `percentile_cont(0.5) WITHIN GROUP (ORDER BY x)`; aggregate first if x is per-entity."
  - "Top-N per group: aggregate → `rank()`/`row_number()` with PARTITION BY → filter in outer query."
  - "Say your assumptions out loud: ties? NULLs? time zone? Interviewers grade the questions you ask."
reasoning:
  - kind: better
    prompt: |
      "Find the second-highest price." Which answer does an interviewer want?
    choices:
      - text: "`ORDER BY price DESC OFFSET 1 LIMIT 1`"
        sql: SELECT price FROM products ORDER BY price DESC OFFSET 1 LIMIT 1;
        why: If two products share the top price, this returns the top price again. Ties break it.
      - text: "`dense_rank() OVER (ORDER BY price DESC)` and keep rank 2"
        correct: true
        sql: |
          SELECT DISTINCT price FROM (
            SELECT price, dense_rank() OVER (ORDER BY price DESC) AS r FROM products WHERE price IS NOT NULL) t
          WHERE r = 2;
        why: Ties share a rank, NULLs are excluded, and it generalises to the Nth. Say why out loud; that's what's being tested.
      - text: "`SELECT max(price) - 1 FROM products`"
        why: That's arithmetic on the top price, not a price anyone has.
    takeaway: |
      Interviewers test **edge cases** (ties, NULLs, N > count). Name them before writing the query.
video:
  why:
    - show: "You've seen this before"
      say: "You're in an interview. They tell you a story about hotels, or films, or cricket scores. Your heart's going a bit fast. But listen underneath the story, because there are only about six questions in there, and you know them all."
  how:
    - show: "Listen for the shape"
      say: "Top something per something? Number the rows in each group. Days in a row? The staircase trick. Compared to last time? Lag. Never did a thing? Not exists. Once you hear the shape, the story stops mattering."
    - show: "Talk before you type"
      say: "And don't start typing straight away. Say it back to them. So you want one row per customer? What if two of them tie? Can this be empty? It buys you time, and it's exactly what they're hoping to hear."
    - show: "Ties and blanks"
      say: "Most people who fail don't get stuck. They write something that looks right, and trips over a tie, or over a null. So mention those before they do. It's the easiest way to stand out."
  recap:
    - show: "Think out loud"
      say: "If you freeze, say what you're thinking anyway. They can't help a silent person. And they're not looking for a perfect query. They're trying to picture working next to you."
---
## Why

SQL interviews reuse a small set of patterns dressed in different stories: "second highest salary", "users active three days in a row", "median basket size", "top seller per region". If you recognise the pattern, the story doesn't matter. Every one of them uses tools from Levels 2–3; this lesson is about **recognising** which tool.

## What

| The question says… | Pattern | Tool |
|---|---|---|
| "Nth highest", "second largest" | ranking with ties | `dense_rank()` |
| "N days/months in a row", "streak" | gaps and islands | `x - row_number()` |
| "median", "p90" | percentile | `percentile_cont` |
| "top / best per category" | top-N per group | `rank()` + PARTITION BY |
| "customers who never…" | anti-join | `NOT EXISTS` |
| "first / latest per user" | first per group | `row_number() = 1` or `DISTINCT ON` |


```viz
type: window
order: price desc
func: dense_rank
as: "dense_rank()"
table:
  name: products
  cols: [name, price]
  rows: [[Smartwatch, 5999], [Mechanical Keyboard, 4599], [Gaming Mouse, 4599], [Running Shoes, 3999]]
```

## How

Talk through it the way an interviewer wants:

1. Restate the question and **ask about edge cases** (ties, NULLs, duplicates, time zones).
2. Describe the **shape** of the intermediate tables (one row per what?).
3. Write it as CTEs, one step each.
4. Sanity-check the result's row count.

## Gotcha

The most common interview failure is a correct-looking query that silently mishandles **ties** or **NULLs**: `LIMIT` instead of `rank`, `NOT IN` with a nullable column, `count(*)` after a fan-out join. Mention them before the interviewer does.
