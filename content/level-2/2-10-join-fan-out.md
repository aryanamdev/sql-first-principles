---
level: 2
title: "Join fan-out: why your totals doubled"
example: |
  -- Order 291 has 4 items and was (wrongly) charged twice.
  SELECT i.order_id, i.product_id, i.quantity * i.unit_price AS line_total, p.id AS payment_id, p.amount
  FROM order_items i
  JOIN payments p ON p.order_id = i.order_id
  WHERE i.order_id = 291;
predict:
  question: "Order 291 has 4 item rows and 2 payment rows. Joining items to payments on order_id gives how many rows?"
  sql: |
    SELECT * FROM order_items i JOIN payments p ON p.order_id = i.order_id WHERE i.order_id = 291;
  kind: rowcount
exercises:
  - prompt: |
      Finance wants, for every **delivered** order: order id, **items total** (sum of quantity × unit_price), and **amount paid** (sum of payments). Some orders have no payment row yet: they should still appear, with NULL paid.
    solution: |
      SELECT o.id, i.items_total, p.paid
      FROM orders o
      JOIN (SELECT order_id, sum(quantity * unit_price) AS items_total FROM order_items GROUP BY order_id) i ON i.order_id = o.id
      LEFT JOIN (SELECT order_id, sum(amount) AS paid FROM payments GROUP BY order_id) p ON p.order_id = o.id
      WHERE o.status = 'delivered';
    hints:
      - "Joining order_items and payments directly multiplies rows (items × payments) for every order."
      - "Aggregate each child table down to one row per order_id first (derived tables), then join those."
      - "JOIN (SELECT order_id, sum(quantity * unit_price) AS items_total FROM order_items GROUP BY order_id) i … LEFT JOIN (SELECT order_id, sum(amount) AS paid FROM payments GROUP BY order_id) p …"
    explain: |
      Each derived table has **one row per order**, so joining them can't multiply anything. This is *the* fix for fan-out: **aggregate before you join**.
  - prompt: |
      Now find the **double charges**: orders whose amount paid is **different** from their items total. Columns: order id, items total, paid.
    solution: |
      SELECT o.id, i.items_total, p.paid
      FROM orders o
      JOIN (SELECT order_id, sum(quantity * unit_price) AS items_total FROM order_items GROUP BY order_id) i ON i.order_id = o.id
      JOIN (SELECT order_id, sum(amount) AS paid FROM payments GROUP BY order_id) p ON p.order_id = o.id
      WHERE p.paid <> i.items_total;
    hints:
      - "Same two pre-aggregated tables as the last exercise."
      - "Keep only orders that have payments, then compare the two sums."
      - "… JOIN (… payments …) p ON p.order_id = o.id WHERE p.paid <> i.items_total;"
    explain: |
      With correct, pre-aggregated totals, the real anomaly pops out: the gateway glitch that charged some orders twice. With a naive join, **every** multi-item order would look wrong.
  - prompt: |
      Customer success wants, per customer id: **number of orders** and **number of payments**. Customers whose orders have no payments still count their orders. Columns: customer_id, orders, payments.
    solution: |
      SELECT o.customer_id, count(DISTINCT o.id), count(p.id)
      FROM orders o
      LEFT JOIN payments p ON p.order_id = o.id
      GROUP BY o.customer_id;
    hints:
      - "Try count(*) first: an order with 2 payments is counted twice."
      - "Count distinct order ids, and count payment ids (NULL for unpaid orders isn't counted)."
      - "SELECT o.customer_id, count(DISTINCT o.id), count(p.id) FROM orders o LEFT JOIN payments p ON p.order_id = o.id GROUP BY o.customer_id;"
    explain: |
      `count(DISTINCT o.id)` undoes the fan-out for counting: each order counts once no matter how many payment rows it dragged along. (It can't fix `sum`, though: summing duplicated amounts still double-counts. For sums, pre-aggregate.)
keyidea:
  - "Joining a parent to a child repeats the parent once **per child row**: that's normal."
  - "Joining a parent to **two** children multiplies: rows = items × payments. Sums from either side are now wrong."
  - "Fix: **aggregate each child to one row per key first**, then join (derived tables)."
  - "`count(DISTINCT id)` fixes counts after a fan-out, but not sums."
  - "Sanity check: before trusting a total, compare the row count with and without the join."
reasoning:
  - kind: bug
    prompt: |
      Order 291 has items worth ₹8,895 in total, but this report says ₹17,790. What happened?
    sql: |
      SELECT o.id, sum(i.quantity * i.unit_price) AS items_total
      FROM orders o
      JOIN order_items i ON i.order_id = o.id
      JOIN payments p ON p.order_id = o.id
      WHERE o.id = 291
      GROUP BY o.id;
    choices:
      - text: "The order has two payment rows, so joining payments **repeats every item row twice** before the sum."
        correct: true
        sql: "SELECT sum(quantity * unit_price) FROM order_items WHERE order_id = 291;"
        why: |
          Joining a parent to two child tables multiplies rows: items × payments. Every item is summed once per payment. Aggregate each child separately, then join.
      - text: "`sum` counts NULL prices twice."
        why: "sum ignores NULLs; it never counts anything twice by itself."
      - text: "The GROUP BY should include the item id."
        why: "That would split the result into one row per item, not fix the total."
      - text: "Prices are stored in paise, not rupees."
        why: "The units are rupees everywhere in ShopKart; the factor of exactly 2 points to duplicated rows."
    takeaway: |
      If a total is a clean multiple too big, suspect **fan-out**: a join to a second child table repeated the rows. Aggregate before you join.
video:
  why:
    - show: "The bill that came to double"
      say: "You go out to eat with friends, and somehow the bill's exactly double what you had. You don't say, oh well. You check it. That's what I want you to do when a total looks too neat."
    - show: "Revenue doubled. Nobody sold more."
      say: "Finance runs the revenue report, and some orders show double the money. No error, no warning. The numbers are just bigger than reality."
    - show: "The most common silent bug in SQL"
      say: "This is called fan out, and it's the most common silent bug in analytics. To avoid it, you have to understand one thing about joins."
  how:
    - show: "Rows multiply across two children"
      say: "A join returns one row per matching pair. Order two ninety one has four items and two payments. Join both, and you get four times two, eight rows. Every item is now counted twice."
    - show: "Aggregate first, then join"
      say: "The fix is simple. Shrink each child table to one row per order first. Then join. One row times one row can't multiply anything."
      code: |
        SELECT o.id, i.items_total, p.paid
        FROM orders o
        JOIN (SELECT order_id, sum(quantity * unit_price) AS items_total
              FROM order_items GROUP BY order_id) i ON i.order_id = o.id
        JOIN (SELECT order_id, sum(amount) AS paid
              FROM payments GROUP BY order_id) p ON p.order_id = o.id;
    - show: "Not distinct. Please."
      say: "You'll be tempted to fix it by adding distinct inside the sum. Don't. If two different items cost the same, it'll drop one of them, and now you're wrong in the other direction."
  recap:
    - show: "Two children multiply"
      say: "Joining a parent to two child tables multiplies the rows."
    - show: "Aggregate before you join"
      say: "If a total looks a clean multiple too big, suspect fan out, and aggregate before you join."
---
## Why

Finance builds "revenue per order" by joining orders → order_items → payments and summing. The numbers come out **too big**: some orders show double or quadruple revenue. Nothing errored. This is the single most common silent bug in analytics SQL: **join fan-out**.

## What

A join returns one row **per matching pair**. Order 291 has 4 items and 2 payments, so joining both to it gives 4 × 2 = **8 rows**:

```viz
type: join
kind: inner
on: [order_id, order_id]
left: {name: order_items, cols: [item, order_id, line_total], rows: [[A, 291, 500], [B, 291, 800], [C, 291, 400], [D, 291, 600]]}
right: {name: payments, cols: [payment, order_id, amount], rows: [[P1, 291, 2300], [P2, 291, 2300]]}
```

Now `sum(line_total)` counts every item **twice**, and `sum(amount)` counts every payment **four times**. The rows "fanned out".

> **Mental model:** every join asks *"how many partners does each row have?"* If the answer can be more than 1 on **two different sides**, the counts multiply.

## How

**Aggregate before you join**: collapse each child to one row per key:

```sql
SELECT o.id, i.items_total, p.paid
FROM orders o
JOIN (SELECT order_id, sum(quantity * unit_price) AS items_total
      FROM order_items GROUP BY order_id) i ON i.order_id = o.id
JOIN (SELECT order_id, sum(amount) AS paid
      FROM payments GROUP BY order_id) p ON p.order_id = o.id;
```

## Gotcha

`SELECT DISTINCT` on a fanned-out result looks like it fixes things, until two **genuinely different** rows happen to have identical values (two payments of the same amount) and DISTINCT silently merges them. Don't patch fan-out with DISTINCT; restructure the query.
