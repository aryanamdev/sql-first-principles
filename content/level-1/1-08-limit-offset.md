---
level: 1
title: Top-N and pages with LIMIT and OFFSET
example: |
  SELECT name, price
  FROM products
  ORDER BY price DESC
  LIMIT 5;
predict:
  question: "There are 24 products. How many rows does `LIMIT 100` return?"
  sql: |
    SELECT * FROM products ORDER BY price LIMIT 100;
  kind: rowcount
exercises:
  - prompt: |
      The homepage banner shows the **3 most expensive products**: **name and price**, priciest first.
    solution: |
      SELECT name, price FROM products ORDER BY price DESC LIMIT 3;
    ordered: true
    hints:
      - "Sort first, then cut."
      - "ORDER BY price DESC, then LIMIT."
      - "SELECT name, price FROM products ORDER BY price DESC LIMIT 3;"
    explain: |
      `ORDER BY` runs before `LIMIT`, so the 3 you keep are the 3 most expensive, not 3 random rows.
  - prompt: |
      The live-orders ticker shows the **5 most recent orders**: **id and ordered_at**, newest first.
    solution: |
      SELECT id, ordered_at FROM orders ORDER BY ordered_at DESC LIMIT 5;
    ordered: true
    hints:
      - "Most recent = largest timestamp."
      - "ORDER BY ordered_at DESC, then LIMIT 5."
      - "SELECT id, ordered_at FROM orders ORDER BY ordered_at DESC LIMIT 5;"
    explain: |
      Newest first is `DESC` on the timestamp; `LIMIT 5` keeps the first five.
  - prompt: |
      The product list shows **5 products per page, sorted by name**. Return **page 2**: just the **name** column.
    solution: |
      SELECT name FROM products ORDER BY name LIMIT 5 OFFSET 5;
    ordered: true
    hints:
      - "Page 2 means skip page 1's rows."
      - "OFFSET skips rows; LIMIT keeps rows. Page n skips (n−1) × 5."
      - "ORDER BY name LIMIT 5 OFFSET 5"
    explain: |
      `OFFSET 5` skips the first page, `LIMIT 5` keeps the next five. Page *n* = `LIMIT 5 OFFSET (n−1)*5`.
keyidea:
  - "`LIMIT n` keeps at most n rows: it's a ceiling, not a promise."
  - "`LIMIT` without `ORDER BY` gives *some* n rows, not the *top* n."
  - "`OFFSET k` skips k rows: page n = `LIMIT size OFFSET (n−1)*size`."
  - "Ties at the cut-off are picked arbitrarily; use `FETCH FIRST n ROWS WITH TIES` to include them."
reasoning:
  - kind: fast
    prompt: |
      An activity feed shows 20 rows per page with `ORDER BY id LIMIT 20 OFFSET 100000`. Page 5,000 takes seconds; page 1 is instant. What's the best fix?
    choices:
      - text: "Add an index on `id`."
        why: |
          `id` is the primary key, so it's already indexed. The cost isn't finding rows; it's that OFFSET must **read and throw away** 100,000 rows before returning 20.
      - text: "Keyset pagination: remember the last id shown and ask for `WHERE id > :last_id ORDER BY id LIMIT 20`."
        correct: true
        why: |
          The index jumps straight to the last id and reads just 20 rows, so page 5,000 costs the same as page 1. It also doesn't skip or repeat rows when new rows are inserted between page loads.
      - text: "Increase the page size to 100 so there are fewer pages."
        why: "Fewer pages, but deep pages are still slow for the same reason: everything before the offset is read and discarded."
      - text: "Cache page 1."
        why: "Helps page 1, which was already fast. Deep pages stay slow."
    takeaway: |
      `OFFSET n` costs work proportional to **n**. For deep or infinite scrolling, paginate by a key: `WHERE key > last_seen ORDER BY key LIMIT k`.
---
## Why

Nobody reads 1,500 rows. The homepage needs *the top 3*. A product list shows *page 2 of 5*. You need to keep only a slice of the sorted result.

## What

- `LIMIT n`: keep the first n rows.
- `OFFSET k`: skip the first k rows, then apply LIMIT.

They run **last** on the assembly line: FROM → WHERE → SELECT → ORDER BY → **LIMIT/OFFSET**. So the cut happens **after** sorting.

> **Mental model:** a sorted deck of cards. `OFFSET` deals cards onto the discard pile; `LIMIT` deals the next few into your hand.


```viz
type: steps
steps:
  - caption: "ORDER BY price DESC sorts first: the most expensive product is on top."
    tables: [{name: products, cols: [name, price], rows: [[Smartwatch, 5999], [Mechanical Keyboard, 4599], [Running Shoes, 3999], [Bluetooth Speaker, 3499], [Cricket Bat, 3299], [Denim Jacket, 2999]]}]
  - caption: "LIMIT 3 keeps the first 3 rows of the sorted result."
    tables: [{name: products, cols: [name, price], rows: [[Smartwatch, 5999], [Mechanical Keyboard, 4599], [Running Shoes, 3999], [Bluetooth Speaker, 3499], [Cricket Bat, 3299], [Denim Jacket, 2999]], highlight: [0, 1, 2], drop: [3, 4, 5]}]
  - caption: "OFFSET 3 LIMIT 3 skips the first page and keeps the next 3: page 2."
    tables: [{name: products, cols: [name, price], rows: [[Smartwatch, 5999], [Mechanical Keyboard, 4599], [Running Shoes, 3999], [Bluetooth Speaker, 3499], [Cricket Bat, 3299], [Denim Jacket, 2999]], highlight: [3, 4, 5], drop: [0, 1, 2]}]
```

## How

```sql
SELECT name, price FROM products ORDER BY price DESC LIMIT 5;          -- top 5
SELECT name FROM products ORDER BY name LIMIT 5 OFFSET 10;             -- page 3
```

## Gotcha

**Ties at the boundary.** If the 3rd and 4th most expensive products had the same price, `LIMIT 3` would keep one of them **arbitrarily**. If a stakeholder says *"top 3, ties included"*, use:

```sql
SELECT name, price FROM products ORDER BY price DESC
FETCH FIRST 3 ROWS WITH TIES;
```

Also: large `OFFSET`s are slow on big tables, because Postgres still has to walk past every skipped row. (Level 4 shows *keyset pagination*.)
