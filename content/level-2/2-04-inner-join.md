---
level: 2
title: "INNER JOIN: matching rows across tables"
example: |
  SELECT o.id, o.ordered_at, c.name, c.city
  FROM orders o
  JOIN customers c ON c.id = o.customer_id
  ORDER BY o.id
  LIMIT 10;
predict:
  question: "Every order has exactly one customer. How many rows does joining orders to customers return?"
  sql: |
    SELECT o.id, c.name FROM orders o JOIN customers c ON c.id = o.customer_id;
  kind: rowcount
exercises:
  - prompt: |
      Support needs every **cancelled** order with the **customer's name and email**. Columns: order id, name, email.
    solution: |
      SELECT o.id, c.name, c.email
      FROM orders o
      JOIN customers c ON c.id = o.customer_id
      WHERE o.status = 'cancelled';
    hints:
      - "Status lives in orders; name and email live in customers."
      - "orders.customer_id points to customers.id: that's your ON condition."
      - "SELECT o.id, c.name, c.email FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.status = 'cancelled';"
    explain: |
      The JOIN glues each order to its customer row; `WHERE` then keeps the cancelled ones. Aliases (`o`, `c`) keep it short and make it obvious which table each column comes from.
  - prompt: |
      The returns team wants each return with the **product name**: return id, product name, reason.
    solution: |
      SELECT r.id, p.name, r.reason
      FROM returns r
      JOIN products p ON p.id = r.product_id;
    hints:
      - "returns.product_id points to products.id."
      - "FROM returns r JOIN products p ON …"
      - "SELECT r.id, p.name, r.reason FROM returns r JOIN products p ON p.id = r.product_id;"
    explain: |
      One row per return, enriched with the matching product's name.
  - prompt: |
      Category managers want **units sold per category** from `order_items` (sum of quantity). Columns: category, units. Skip nothing: the NULL-category product forms its own row.
    solution: |
      SELECT p.category, sum(i.quantity)
      FROM order_items i
      JOIN products p ON p.id = i.product_id
      GROUP BY p.category;
    hints:
      - "Quantity is in order_items; category is in products."
      - "Join first, then GROUP BY the category."
      - "SELECT p.category, sum(i.quantity) FROM order_items i JOIN products p ON p.id = i.product_id GROUP BY p.category;"
    explain: |
      `FROM … JOIN` builds one wide row per order line (with its product's columns attached). Only then does `GROUP BY` bucket those wide rows by category.
keyidea:
  - "Data is split across tables so each fact is stored **once**. A **JOIN** reassembles it."
  - "`A JOIN B ON condition` = for each row of A, attach every row of B where the condition is true."
  - "INNER JOIN keeps **only matched** rows. A row with no partner disappears."
  - "JOIN happens in FROM, first in the execution order, so WHERE, GROUP BY and SELECT all see the combined row."
reasoning:
  - kind: bug
    prompt: |
      This runs without error and returns 201 rows with real customer names. Why is it still wrong?
    sql: SELECT o.id, c.name FROM orders o JOIN customers c ON c.id = o.id;
    rows: 201
    choices:
      - text: "It matches **order id** to **customer id**: order 5 gets customer 5, which is meaningless. It should be `c.id = o.customer_id`."
        correct: true
        sql: SELECT o.id, c.name FROM orders o JOIN customers c ON c.id = o.customer_id;
        why: |
          Postgres can't know which columns are related; any comparison of two integers is valid. Read the ON clause aloud: *the order's customer_id equals the customer's id*.
      - text: INNER JOIN should be LEFT JOIN.
        why: The join type isn't the problem; the matching columns are.
      - text: Only 201 rows came back, so some customers have no orders.
        why: The count is a symptom of joining on the wrong column, not of missing orders.
    takeaway: |
      A JOIN on the wrong columns **doesn't error**, it returns confident nonsense. Join the foreign key to the primary key it points to.
video:
  why:
    - show: "An order knows a customer id. Not a name."
      say: "Support wants the name and email for order forty two. But the order row only has a number. Customer id, seven. The name lives in a different table."
    - show: "Why split it at all?"
      say: "Why split it? Because if we copied the name into every order, then one name change means editing hundreds of rows, and missing some. So each fact is stored once, and tables point at each other with ids."
    - show: "Splitting needs re-joining"
      say: "But splitting creates a new job. To answer real questions, we need to put the pieces back together. That's a join."
  how:
    - show: "Say how the rows match"
      say: "A join pairs rows from two tables wherever a condition is true. Here: the order's customer id equals the customer's id."
      code: |
        SELECT o.id, c.name, c.email
        FROM orders o
        JOIN customers c ON c.id = o.customer_id;
    - show: "Wrong columns, no error"
      say: "Careful though. If you join on the wrong columns, say order id equals customer id, Postgres won't complain. You'll get confident nonsense. Always read the on clause out loud, and check it makes sense."
    - show: "Guess the count"
      say: "And get into this habit from day one. Before you run a join, guess how many rows you'll get. If you're far off, you've either found a mistake, or learned something about the data. Both are good."
  recap:
    - show: "Facts are stored once"
      say: "Facts are stored once, and linked with ids."
    - show: "JOIN puts them back together"
      say: "A join pairs matching rows, and an inner join keeps only the rows that found a partner."
---
## Why

An order row says `customer_id = 42`. Support wants a **name** and an **email** to call. The name lives in `customers`. We could copy the name into every order, but then a name change means editing hundreds of rows (and missing some). So databases store each fact **once** and **link** tables by ids. To answer questions, we need to **re-attach** the linked rows.

## What

`JOIN … ON` pairs rows from two tables whenever the `ON` condition is true. Row matching, no Venn diagrams:

```viz
type: join
kind: inner
on: [customer_id, id]
left: {name: orders, cols: [id, customer_id], rows: [[101, 7], [102, 9], [103, 7]]}
right: {name: customers, cols: [id, name], rows: [[7, Asha], [9, Dev], [12, Meera]]}
```

Asha appears twice (two orders). Meera has no order, so she's **not in the output**. That's what *inner* means: only matched pairs survive.

## How

```sql
SELECT o.id, c.name
FROM orders o                              -- alias o
JOIN customers c ON c.id = o.customer_id;  -- JOIN = INNER JOIN
```

Write `ON` as **"the foreign key equals the primary key it points to"**. The Schema panel shows these links as →.

## Gotcha

Joining on the **wrong columns** doesn't error. It silently returns garbage:

```sql
JOIN customers c ON c.id = o.id   -- order 5 matched to customer 5. Meaningless!
```

Always read your ON clause aloud: *"the order's **customer_id** equals the customer's **id**."*
