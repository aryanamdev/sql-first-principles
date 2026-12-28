---
level: 2
title: "Subqueries: a query inside a query"
example: |
  SELECT name, price
  FROM products
  WHERE price > (SELECT avg(price) FROM products)
  ORDER BY price DESC;
predict:
  question: "Each subquery returns one value. What does the outer query return?"
  sql: |
    SELECT (SELECT max(price) FROM products) - (SELECT min(price) FROM products);
  kind: value
exercises:
  - prompt: |
      Merchandising wants products **cheaper than the average product price**: name and price.
    solution: |
      SELECT name, price FROM products
      WHERE price < (SELECT avg(price) FROM products);
    hints:
      - "You can't write WHERE price < avg(price): aggregates aren't allowed in WHERE."
      - "Compute the average in its own little query, in parentheses."
      - "SELECT name, price FROM products WHERE price < (SELECT avg(price) FROM products);"
    explain: |
      The inner query runs first and returns **one value** (≈ 1953). The outer query then compares every product to that number.
  - prompt: |
      The Pune city manager wants every order placed by a **Pune** customer: order id and ordered_at. City spelling is messy (case, spaces).
    solution: |
      SELECT id, ordered_at FROM orders
      WHERE customer_id IN (SELECT id FROM customers WHERE lower(trim(city)) = 'pune');
    hints:
      - "First: which customer ids are in Pune? That's a list."
      - "Use IN (subquery): the subquery returns one column of ids."
      - "SELECT id, ordered_at FROM orders WHERE customer_id IN (SELECT id FROM customers WHERE lower(trim(city)) = 'pune');"
    explain: |
      `IN (subquery)` checks membership in a **list** the subquery produces. A JOIN would also work; IN reads closer to the question ("orders whose customer is one of these").
  - prompt: |
      *"What was the very last order of the year?"* Return its **id, customer_id and ordered_at**.
    solution: |
      SELECT id, customer_id, ordered_at FROM orders
      WHERE ordered_at = (SELECT max(ordered_at) FROM orders);
    hints:
      - "Find the latest timestamp first, then the order(s) with that timestamp."
      - "WHERE ordered_at = (SELECT max(…) …)"
      - "SELECT id, customer_id, ordered_at FROM orders WHERE ordered_at = (SELECT max(ordered_at) FROM orders);"
    explain: |
      `ORDER BY ordered_at DESC LIMIT 1` also works, but if two orders tied for last, it would silently pick one. `= (SELECT max(…))` returns **all** of them.
keyidea:
  - "A **subquery** is a full SELECT in parentheses, used where a value or a list is expected."
  - "**Scalar** subquery: returns one value → use with `=`, `<`, `>`."
  - "**List** subquery: returns one column of many rows → use with `IN`."
  - "Great for comparing rows to an aggregate (`price > (SELECT avg(price) …)`), which WHERE can't do directly."
reasoning:
  - kind: bug
    prompt: |
      This worked last month and fails today with *more than one row returned by a subquery*. What changed, and what's the fix?
    sql: "SELECT id FROM orders WHERE customer_id = (SELECT id FROM customers WHERE lower(trim(city)) = 'pune');"
    fails: true
    choices:
      - text: "More than one Pune customer now exists. `=` expects one value; use `IN (…)` for a list."
        correct: true
        sql: "SELECT id FROM orders WHERE customer_id IN (SELECT id FROM customers WHERE lower(trim(city)) = 'pune');"
        why: |
          The query only "worked" while the subquery happened to return one row. IN handles any number of rows, including one.
      - text: Subqueries can't be used in WHERE.
        why: They can, as a single value or as a list.
      - text: lower() can't be used inside subqueries.
        why: Any function works inside a subquery.
    takeaway: |
      Use `=` with a subquery only when it can **never** return more than one row. Otherwise use **IN**.
video:
  why:
    - show: "More than average, please"
      say: "Which of our products cost more than average? Sounds easy. But hold on. To answer it, you first need the average. That's a question sitting inside another question."
    - show: "Don't copy the number"
      say: "You could run one query, get the average, and type that number into a second query. And it would be right, until someone changes a price tomorrow. Then you've got yesterday's number baked into today's report."
  how:
    - show: "Let the database fetch it"
      say: "So put the first question inside the second, in brackets. The database works out the inside first, gets one number, and drops it into place. Always fresh."
      code: |
        WHERE price > (SELECT avg(price) FROM products)
    - show: "One, or many?"
      say: "You do need to know how many answers the inside gives back. If you say equals, it has to be exactly one. Ask for a customer id equal to everyone living in Delhi, and Postgres stops you, because that's not one customer. For a list, say in."
  recap:
    - show: "Read it from the inside"
      say: "When you meet one of these in someone else's code, don't read it top to bottom. Find the innermost brackets, work out what they give, and then move outwards."
---
## Why

*"Which products cost more than average?"* We know `WHERE price > avg(price)` fails: WHERE runs before aggregates exist. We could run two queries (find the average, copy the number, paste it into a second query), but the average changes whenever prices change. We want the database to **compute the number and use it** in one go.

## What

A **subquery** is a SELECT inside parentheses, placed where a value or list would go. Postgres runs it and substitutes the result.

```
WHERE price > (SELECT avg(price) FROM products)
         ↓ runs first, returns 1953.17
WHERE price > 1953.17
```

```viz
type: steps
steps:
  - caption: "1. The inner query runs first: SELECT avg(price) FROM products."
    say: "The inside goes first. What's the average price?"
    tables: [{name: inner query, cols: ["avg(price)"], rows: [[1953.17]]}]
  - caption: "2. Its single value is plugged into the outer query: WHERE price > 1953.17."
    say: "That one number gets dropped into the outer query, as if you'd typed it yourself."
    tables:
      - {name: inner query, cols: ["avg(price)"], rows: [[1953.17]], highlight: [0]}
      - {name: products, cols: [name, price], rows: [[Smartwatch, 5999], [Notebook Pack, 349], [Running Shoes, 3999], [Yoga Mat, 799], [Denim Jacket, 2999]]}
  - caption: "3. Rows above the average are kept."
    say: "And now it's just an ordinary filter. Anything above the average stays."
    tables:
      - {name: inner query, cols: ["avg(price)"], rows: [[1953.17]]}
      - {name: products, cols: [name, price], rows: [[Smartwatch, 5999], [Notebook Pack, 349], [Running Shoes, 3999], [Yoga Mat, 799], [Denim Jacket, 2999]], highlight: [0, 2, 4], drop: [1, 3]}
```

Two shapes so far:

| Subquery returns | Use it with | Example |
|---|---|---|
| one value (1 row × 1 column) | `=`, `<`, `>` … | `price > (SELECT avg(price) …)` |
| one column, many rows | `IN`, `NOT IN` | `customer_id IN (SELECT id …)` |

## How

```sql
SELECT id FROM orders
WHERE customer_id IN (
  SELECT id FROM customers WHERE city = 'Delhi'
);
```

Indent the inner query and read it **first**: what does it return? Then read the outer one.

## Gotcha

`=` expects **one** value. If the subquery returns several rows:

```sql
WHERE customer_id = (SELECT id FROM customers WHERE city = 'Delhi')
-- ERROR: more than one row returned by a subquery used as an expression
```

Use `IN` for lists. (It might even work today with one Delhi customer, then break when a second one signs up.)
