---
level: 4
title: "UPSERT: insert or update in one statement"
example: |
  -- Insert a category; if that id already exists, leave it alone.
  INSERT INTO categories (id, name, parent_id)
  VALUES (21, 'Smart Home', 2), (2, 'Gadgets', 1)
  ON CONFLICT (id) DO NOTHING
  RETURNING *;
predict:
  question: "Category 2 already exists. How many rows does RETURNING show?"
  sql: |
    INSERT INTO categories (id, name, parent_id)
    VALUES (2, 'Gadgets', 1)
    ON CONFLICT (id) DO NOTHING
    RETURNING *;
  kind: rowcount
exercises:
  - prompt: |
      The supplier sends a product feed. Apply it: **existing ids get the new price and stock; new ids are inserted.**

      ```
      id | name                | category    | price   | cost    | stock
      1  | Wireless Earbuds    | Electronics | 2299.00 | 1400.00 | 150
      4  | Bluetooth Speaker   | Electronics | 3499.00 | 2100.00 | 40
      25 | Smart Plug          | Electronics |  799.00 |  350.00 | 300
      ```
    solution: |
      INSERT INTO products (id, name, category, price, cost, stock) VALUES
        (1,  'Wireless Earbuds',  'Electronics', 2299, 1400, 150),
        (4,  'Bluetooth Speaker', 'Electronics', 3499, 2100, 40),
        (25, 'Smart Plug',        'Electronics',  799,  350, 300)
      ON CONFLICT (id) DO UPDATE
        SET price = EXCLUDED.price, stock = EXCLUDED.stock;
    check: |
      SELECT id, name, price, stock FROM products ORDER BY id
    hints:
      - "One INSERT with all three rows, plus an ON CONFLICT clause for the ids that already exist."
      - "ON CONFLICT (id) DO UPDATE SET … ; EXCLUDED.col is the value you tried to insert."
      - "… ON CONFLICT (id) DO UPDATE SET price = EXCLUDED.price, stock = EXCLUDED.stock;"
    explain: |
      For each row: no conflict → inserted; conflict on `id` → the existing row is updated with values from `EXCLUDED` (the row that was refused). One statement, no "check then insert" race.
  - prompt: |
      Analytics counts product page views. Run this setup, then **add a batch of views** in one upsert: the batch is product **1, 1, 2, 3, 3, 3** (one row per view).

      ```sql
      CREATE TABLE page_views (product_id int PRIMARY KEY, views int NOT NULL);
      INSERT INTO page_views VALUES (1, 10), (2, 5);
      ```
    solution: |
      CREATE TABLE page_views (product_id int PRIMARY KEY, views int NOT NULL);
      INSERT INTO page_views VALUES (1, 10), (2, 5);
      INSERT INTO page_views (product_id, views)
      SELECT product_id, count(*)
      FROM (VALUES (1), (1), (2), (3), (3), (3)) AS batch(product_id)
      GROUP BY product_id
      ON CONFLICT (product_id) DO UPDATE
        SET views = page_views.views + EXCLUDED.views;
    check: |
      SELECT product_id, views FROM page_views ORDER BY product_id
    hints:
      - "Inserting the raw batch fails: the same product_id appears twice in one statement."
      - "GROUP BY the batch first (one row per product with its count), then upsert, adding to the existing count."
      - "… SELECT product_id, count(*) FROM (VALUES (1), (1), (2), (3), (3), (3)) AS batch(product_id) GROUP BY product_id ON CONFLICT (product_id) DO UPDATE SET views = page_views.views + EXCLUDED.views;"
    explain: |
      `page_views.views` is the stored value, `EXCLUDED.views` the incoming one, so `+` accumulates. Product 3 had no row and is inserted with 3.
  - prompt: |
      Merge these categories into the tree, **skipping any id that already exists**: (19, 'Gym', 5), (21, 'Smart Home', 2), (22, 'Stationery', 6).
    solution: |
      INSERT INTO categories (id, name, parent_id)
      VALUES (19, 'Gym', 5), (21, 'Smart Home', 2), (22, 'Stationery', 6)
      ON CONFLICT (id) DO NOTHING;
    check: |
      SELECT id, name, parent_id FROM categories ORDER BY id
    hints:
      - "Some of these ids exist; a plain INSERT would fail on the first duplicate."
      - "ON CONFLICT (id) DO NOTHING skips the conflicting rows and inserts the rest."
      - "INSERT INTO categories (id, name, parent_id) VALUES (19, 'Gym', 5), (21, 'Smart Home', 2), (22, 'Stationery', 6) ON CONFLICT (id) DO NOTHING;"
    explain: |
      Category 19 stays "Fitness"; 21 and 22 are added. DO NOTHING is the idempotent "make sure these exist" pattern: running it twice changes nothing the second time.
keyidea:
  - "`INSERT … ON CONFLICT (key) DO UPDATE SET col = EXCLUDED.col` = insert new rows, update existing ones: an **upsert**."
  - "`EXCLUDED` is the row you tried to insert; the table name refers to the stored row."
  - "`ON CONFLICT … DO NOTHING` = insert only what's missing (idempotent loads)."
  - "It needs a PRIMARY KEY or unique constraint on exactly the conflict columns."
  - "One statement can't update the same row twice: aggregate duplicates in the batch first."
reasoning:
  - kind: bug
    prompt: |
      A nightly sync upserts categories in one batch. It fails with *ON CONFLICT DO UPDATE command cannot affect row a second time*. Why?
    sql: "INSERT INTO categories (id, name, parent_id) VALUES (30, 'A', 1), (30, 'B', 1) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;"
    fails: true
    choices:
      - text: "The batch itself contains **the same key twice**. Postgres won't guess which version should win. Deduplicate the batch first (keep the latest per key)."
        correct: true
        why: |
          Upsert resolves conflicts with existing rows, not between rows of the same statement. Clean the input, then upsert.
      - text: ON CONFLICT only works with a single row.
        why: It works with any number of rows, as long as each key appears once.
      - text: The id 30 already exists.
        why: That's exactly what ON CONFLICT is for; it would update it.
    takeaway: |
      Upsert input must have **one row per key**. Deduplicate before you upsert.
video:
  why:
    - show: "Ten thousand products, every night"
      say: "Every night a supplier sends you a list of ten thousand products. Some are new. Some you already have, with a new price. For each one, you have to decide. Add it, or update it?"
    - show: "Look, then leap"
      say: "The obvious way is to check first. Is it there? No? Then add it. But suppose two of these jobs run at the same moment. Both look. Both see nothing. Both add it. Now you've got two."
  how:
    - show: "Say it all in one breath"
      say: "So don't look first. Just say what you want, in one sentence. Insert this. And if it's already there, update it instead. The database does both parts together, with no gap for anyone to slip into."
      code: |
        INSERT INTO products (sku, price) VALUES ('A1', 499)
        ON CONFLICT (sku)
        DO UPDATE SET price = EXCLUDED.price;
    - show: "Already there, according to what?"
      say: "It needs to know what already there means. So it relies on a unique rule, like one row per product code. Without that rule, nothing ever conflicts, and Postgres will tell you so."
    - show: "Excluded is the new one"
      say: "And that odd word, excluded? It's just the row that tried to get in and couldn't. The new price is waiting outside in the excluded row, and you're bringing it in."
  recap:
    - show: "Safe to run twice"
      say: "The lovely part is what happens if the job crashes halfway. You just run it again. Same input, same result, no harm done."
---
## Why

A supplier sends 10,000 products every night. Some are new, some exist with a new price. The naive way: for each row, SELECT to see if it exists, then INSERT or UPDATE. That's 20,000 round trips, and if two jobs run at once, both can see "doesn't exist" and both insert. We want **one atomic statement** that says *insert, or if it's already there, update*.

## What

`INSERT … ON CONFLICT` tells Postgres what to do when an inserted row would break a unique key:

| Incoming row | Already exists? | `DO NOTHING` | `DO UPDATE SET …` |
|---|---|---|---|
| id 25 | no | inserted | inserted |
| id 1 | yes | skipped | existing row updated |

In `DO UPDATE`, `EXCLUDED.col` means the value from the incoming row.


```viz
type: steps
steps:
  - caption: "A supplier feed arrives. Id 1 already exists; id 25 is new."
    say: "Two products arrive from the supplier. One of them we already have. The other's new."
    tables:
      - {name: feed, cols: [id, name, stock], rows: [[1, Wireless Earbuds, 150], [25, Smart Plug, 300]]}
      - {name: products, cols: [id, name, stock], rows: [[1, Wireless Earbuds, 120], [4, Bluetooth Speaker, 0]]}
  - caption: "ON CONFLICT (id) DO UPDATE: the existing row is updated from EXCLUDED, the new one is inserted. One statement, no race."
    say: "And one statement deals with both. The old one gets its new price, and the new one gets added."
    tables:
      - {name: feed, cols: [id, name, stock], rows: [[1, Wireless Earbuds, 150], [25, Smart Plug, 300]], dim: [0, 1]}
      - {name: products, cols: [id, name, stock], rows: [[1, Wireless Earbuds, 150], [4, Bluetooth Speaker, 0], [25, Smart Plug, 300]], highlight: [0, 2]}
```

## How

```sql
INSERT INTO products (id, name, category, price, cost, stock)
VALUES (1, 'Wireless Earbuds', 'Electronics', 2299, 1400, 150)
ON CONFLICT (id) DO UPDATE
  SET price = EXCLUDED.price,
      stock = EXCLUDED.stock;
```

## Gotcha

If the batch itself contains the same key twice, Postgres refuses: *ON CONFLICT DO UPDATE command cannot affect row a second time*. It won't guess which of the two incoming rows should win. Deduplicate or aggregate the batch first (GROUP BY the key), then upsert.
