---
level: 1
title: Sorting with ORDER BY
example: |
  SELECT name, price
  FROM products
  ORDER BY price DESC;
predict:
  question: "Some customers have a NULL city. In Postgres, when sorting **DESC**, where do NULLs go? Type the first value you expect (`NULL`, or a city name)."
  sql: |
    SELECT city FROM customers ORDER BY city DESC;
  kind: value
exercises:
  - prompt: |
      Build a budget-friendly catalogue: **name and price**, **cheapest first**. Products with the same price: **alphabetical by name**.
    solution: |
      SELECT name, price FROM products ORDER BY price, name;
    ordered: true
    hints:
      - "ORDER BY sorts ascending (smallest first) by default."
      - "Add a second sort column for ties, separated by a comma."
      - "SELECT name, price FROM products ORDER BY price, name;"
    explain: |
      `ORDER BY price, name` sorts by price; only when prices tie does `name` decide. Two products cost 599 and two cost 999; without the tie-breaker, their order would be random.
  - prompt: |
      The catalogue team wants **category, name, price**: categories **A→Z**, and inside each category the **most expensive first**.
    solution: |
      SELECT category, name, price FROM products ORDER BY category, price DESC;
    ordered: true
    hints:
      - "Each sort column has its own direction."
      - "category ascending, then price descending."
      - "ORDER BY category ASC, price DESC"
    explain: |
      Directions apply **per column**: `ORDER BY category, price DESC` means category ascending, then price descending. The NULL-category *Mystery Box* sorts last (NULLs are "largest" in Postgres).
  - prompt: |
      Growth wants the **newest signups first**: show **id, name, signup_date**. If two customers signed up the same day, **lower id first**.
    solution: |
      SELECT id, name, signup_date FROM customers ORDER BY signup_date DESC, id;
    ordered: true
    hints:
      - "Newest first means descending dates."
      - "Add id as a tie-breaker, ascending."
      - "ORDER BY signup_date DESC, id"
    explain: |
      Dates sort chronologically. `DESC` puts the latest on top; `id` breaks ties deterministically.
keyidea:
  - "**Without ORDER BY, row order is undefined**: never rely on it, even if it looks sorted."
  - "`ORDER BY a, b` sorts by a; b only breaks ties. Each column has its own `ASC`/`DESC`."
  - "Postgres puts NULLs **last** in ASC and **first** in DESC (`NULLS FIRST/LAST` overrides)."
  - "ORDER BY runs **after** SELECT, so it can use aliases."
reasoning:
  - kind: better
    prompt: |
      A product page lists items by price, 10 per page. Customers report seeing the **same product on page 1 and page 2**. Which ORDER BY fixes it?
    choices:
      - text: "`ORDER BY price`"
        why: |
          Several products share a price. Rows that tie can come back in any order, and that order can differ between the query for page 1 and page 2, so items jump pages.
      - text: "`ORDER BY price, id`"
        correct: true
        why: |
          `id` is unique, so it breaks every tie. The order is now **total**: the same every time, so pages never overlap or skip.
      - text: "`ORDER BY price DESC`"
        why: "Changes the direction, not the ties. Same problem, upside down."
      - text: "Remove ORDER BY; rows come back in insertion order."
        why: |
          There is no insertion order guarantee. Without ORDER BY, Postgres returns rows in whatever order is cheapest, which changes as data and plans change.
    takeaway: |
      Any ORDER BY that feeds pagination, top-N or "first per group" needs a **unique tie-breaker** (usually the id).
---
## Why

A table is a **set** of rows. Sets have no order. If you don't ask for an order, Postgres returns rows in whatever order is cheapest for it, and that can change when data grows, an index is added, or Postgres is upgraded. A report that "was sorted yesterday" can quietly stop being sorted.

## What

`ORDER BY` sorts the final result:

- `ASC` (default): smallest first: 1→9, A→Z, oldest→newest
- `DESC`: largest first
- Several columns: the first decides; the next only breaks **ties**.

```viz
type: steps
steps:
  - caption: "Without ORDER BY: rows come back in whatever order Postgres finds cheapest."
    tables:
      - name: products
        cols: [name, price]
        rows: [[Yoga Mat, 799], [Steel Water Bottle, 599], [Table Lamp, 999], [SQL for Humans, 599], [Mystery Box, 999]]
  - caption: "ORDER BY price: cheapest first. But two rows tie at 599 and two at 999, so their order is still a coin toss."
    tables:
      - name: products
        cols: [name, price]
        rows: [[Steel Water Bottle, 599], [SQL for Humans, 599], [Yoga Mat, 799], [Table Lamp, 999], [Mystery Box, 999]]
        highlight: [0, 1, 3, 4]
  - caption: "ORDER BY price, name: name breaks the ties, so the order is the same every time."
    tables:
      - name: products
        cols: [name, price]
        rows: [[SQL for Humans, 599], [Steel Water Bottle, 599], [Yoga Mat, 799], [Mystery Box, 999], [Table Lamp, 999]]
        highlight: [0, 1, 3, 4]
```

Sorting runs near the end of the line, **after `SELECT`**, so it can use aliases: `ORDER BY margin DESC` works.

> **Mental model:** sorting a stack of index cards. First pile by category; within each pile, by price.

## How

```sql
ORDER BY price DESC
ORDER BY category, price DESC
ORDER BY city NULLS FIRST
```

## Gotcha

**Ties.** `ORDER BY price` with two products at 599 returns them in an **arbitrary** order, and it may differ between runs. Anything that depends on exact order (pagination, "top 3", exports compared by diff) needs a **unique tie-breaker**, usually the primary key: `ORDER BY price, id`.
