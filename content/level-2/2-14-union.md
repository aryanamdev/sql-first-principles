---
level: 2
title: "UNION: stacking results on top of each other"
example: |
  -- An activity feed: orders and returns in one timeline.
  SELECT ordered_at AS at, 'order' AS event, id FROM orders
  UNION ALL
  SELECT returned_at, 'return', id FROM returns
  ORDER BY at DESC
  LIMIT 10;
predict:
  question: "UNION (without ALL) removes duplicate rows. How many rows does this return? (Think about DISTINCT city, and NULL.)"
  sql: |
    SELECT city FROM customers
    UNION
    SELECT city FROM customers;
  kind: rowcount
exercises:
  - prompt: |
      Support is on a call with customer **5** and wants their **timeline**: every order (`ordered_at`, `'order'`, order id) and every return (`returned_at`, `'return'`, return id), **oldest first**. Columns: at, event, id.
    solution: |
      SELECT ordered_at, 'order', id FROM orders WHERE customer_id = 5
      UNION ALL
      SELECT r.returned_at, 'return', r.id
      FROM returns r JOIN orders o ON o.id = r.order_id
      WHERE o.customer_id = 5
      ORDER BY 1;
    ordered: true
    hints:
      - "Two queries with the same 3-column shape, stacked."
      - "Returns don't have a customer_id: join to orders to find customer 5's returns."
      - "SELECT ordered_at, 'order', id FROM orders WHERE customer_id = 5 UNION ALL SELECT r.returned_at, 'return', r.id FROM returns r JOIN orders o ON o.id = r.order_id WHERE o.customer_id = 5 ORDER BY 1;"
    explain: |
      Each side is a complete query with its own FROM and WHERE. The single `ORDER BY` at the end sorts the **combined** result. `ORDER BY 1` means "the first column".
  - prompt: |
      The CEO wants a tiny summary table with two columns, label and count, and three rows: `orders`, `payments`, `returns`.
    solution: |
      SELECT 'orders', count(*) FROM orders
      UNION ALL
      SELECT 'payments', count(*) FROM payments
      UNION ALL
      SELECT 'returns', count(*) FROM returns;
    hints:
      - "Three one-row queries, stacked."
      - "Each query: SELECT 'label', count(*) FROM table"
      - "SELECT 'orders', count(*) FROM orders UNION ALL SELECT 'payments', count(*) FROM payments UNION ALL SELECT 'returns', count(*) FROM returns;"
    explain: |
      UNION ALL turns several unrelated aggregates into one report table. Column names come from the first query.
  - prompt: |
      Customer success wants a list of customers to call: anyone who **used a coupon** on an order **or** has **returned** something. Each customer id **once**.
    solution: |
      SELECT customer_id FROM orders WHERE coupon_code IS NOT NULL
      UNION
      SELECT o.customer_id FROM returns r JOIN orders o ON o.id = r.order_id;
    hints:
      - "Two lists of customer ids; some ids appear in both (and many times in each)."
      - "UNION (without ALL) removes duplicates across the whole result."
      - "SELECT customer_id FROM orders WHERE coupon_code IS NOT NULL UNION SELECT o.customer_id FROM returns r JOIN orders o ON o.id = r.order_id;"
    explain: |
      `UNION` de-duplicates everything, including repeats **within** one side. That's exactly "each id once". `UNION ALL` would list a customer once per coupon order plus once per return.
keyidea:
  - "`A UNION ALL B` stacks B's rows under A's. Same **number** of columns, compatible types, matched **by position**."
  - "`UNION` also removes duplicate rows (it's UNION ALL + DISTINCT). It's slower; use it only when you want de-duplication."
  - "Column names come from the first query. One `ORDER BY` at the very end sorts everything."
  - "JOIN adds **columns** (side by side); UNION adds **rows** (on top)."
reasoning:
  - kind: fast
    prompt: |
      You're stacking **this year's orders** and **last year's archived orders** (no order can be in both). Which operator?
    choices:
      - text: "`UNION`"
        why: |
          Correct rows, unnecessary work: UNION must sort or hash every row to find duplicates, and here there can't be any.
      - text: "`UNION ALL`"
        correct: true
        why: "Just appends one result to the other. Same rows, no de-duplication cost. Use it whenever duplicates are impossible or wanted."
      - text: "`FULL JOIN … ON true`"
        why: "A join pairs rows side by side (and here would multiply them); stacking rows is UNION's job."
    takeaway: |
      Default to **UNION ALL**. Use UNION only when you actually need duplicates removed.
video:
  why:
    - show: "Tell me this customer's story"
      say: "A support agent has a customer on the line. She wants to see everything that happened, in order. Ordered this. Returned that. Ordered again. But orders live in one table, and returns live in another."
    - show: "Not beside. On top."
      say: "Your first thought might be a join. But a join puts things side by side, and pairs every order with every return. We don't want pairs. We want one list, one thing under another."
  how:
    - show: "Stack them like papers"
      say: "So we stack them, like two piles of paper made into one. That's union all. Both sides need the same number of columns, with the same kind of thing in each."
      code: |
        SELECT ordered_at AS at, 'order' AS what FROM orders
        UNION ALL
        SELECT returned_at, 'return' FROM returns
        ORDER BY at
    - show: "It matches by position"
      say: "Now, it doesn't read your column names. First goes with first, second with second. Swap two by mistake, and if they happen to be the same type, it'll cheerfully stack prices under quantities."
    - show: "With or without all"
      say: "And about that word all. Without it, the database also hunts for identical rows and deletes them. That's extra work, and sometimes those repeats were real."
  recap:
    - show: "Start with union all"
      say: "So make union all your default. Only drop the all when you actually want duplicates gone."
---
## Why

Support wants a customer's **timeline**: orders and returns, in date order, in one list. They're different tables with different columns, and a JOIN would put them **side by side**, pairing every order with every return. We want them **stacked**: one list, one row per event.

## What

`UNION ALL` glues the rows of two queries together, top to bottom:

```viz
type: union
all: false
top: {name: "SELECT city FROM customers", cols: [city], rows: [[Delhi], [Pune], [Mumbai]]}
bottom: {name: "SELECT city FROM riders", cols: [city], rows: [[Pune], [Goa]]}
```

Rules: both queries return the **same number of columns**, matched **by position** (not by name), with compatible types.

`UNION` (no ALL) does the same and then removes duplicate rows.

> **Mental model:** JOIN is gluing sheets side by side. UNION is stacking sheets on top of each other.

## How

```sql
SELECT ordered_at, 'order', id FROM orders
UNION ALL
SELECT returned_at, 'return', id FROM returns
ORDER BY 1 DESC;
```

## Gotcha

Columns match by **position**, not name. Swap two columns on one side and Postgres happily stacks dates under ids if the types allow it, or fails with a type error if not. Write each side's columns in the same order, and alias them in the first query.
