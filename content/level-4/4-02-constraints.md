---
level: 4
title: "Constraints: rules the database enforces"
example: |
  -- Add a rule, then look at every rule on the products table.
  ALTER TABLE products ADD CONSTRAINT price_positive CHECK (price > 0);
  SELECT conname, pg_get_constraintdef(oid)
  FROM pg_constraint
  WHERE conrelid = 'products'::regclass;
predict:
  question: "ShopKart has no rule about stock yet. Will this UPDATE fail?"
  sql: |
    UPDATE products SET stock = -5 WHERE id = 1;
  kind: error
exercises:
  - prompt: |
      A bug in the warehouse app set some stock to negative numbers. Make it **impossible**: add a rule so `products.stock` can never be below **0**.
    solution: |
      ALTER TABLE products ADD CONSTRAINT stock_not_negative CHECK (stock >= 0);
    check: |
      SELECT grader.fails('UPDATE products SET stock = -1 WHERE id = 1'),
             grader.fails('UPDATE products SET stock = 0 WHERE id = 1')
    hints:
      - "A CHECK constraint is a condition every row must satisfy."
      - "ALTER TABLE … ADD CONSTRAINT some_name CHECK (condition)"
      - "ALTER TABLE products ADD CONSTRAINT stock_not_negative CHECK (stock >= 0);"
    explain: |
      The grader tries a bad update (must be rejected) and a good one (must be allowed). The name is yours to choose; name constraints so error messages are readable.
  - prompt: |
      Customer 201 is a duplicate sign-up of customer 5 (same email, no orders). **Delete customer 201**, then make emails **unique, ignoring case**, so it can't happen again.
    solution: |
      DELETE FROM customers WHERE id = 201;
      CREATE UNIQUE INDEX customers_email_unique ON customers (lower(email));
    check: |
      SELECT (SELECT count(*) FROM customers),
             grader.fails($$INSERT INTO customers (name, email, signup_date) SELECT 'Copy', upper(email), current_date FROM customers WHERE id = 1$$),
             grader.fails($$INSERT INTO customers (name, email, signup_date) VALUES ('New', 'brand.new@example.com', current_date)$$)
    hints:
      - "Try adding the rule first: Postgres refuses while duplicates exist. Clean, then constrain."
      - "A plain UNIQUE (email) treats Asha@x.com and asha@x.com as different. Index the lower-cased value instead."
      - "DELETE FROM customers WHERE id = 201; CREATE UNIQUE INDEX customers_email_unique ON customers (lower(email));"
    explain: |
      A **unique index on an expression** enforces "unique ignoring case". NULL emails are still allowed (many times), because NULL is never equal to NULL.
  - prompt: |
      Orders must only ever have one of the five known statuses: `pending`, `shipped`, `delivered`, `cancelled`, `returned`. Enforce it.
    solution: |
      ALTER TABLE orders ADD CONSTRAINT valid_status
        CHECK (status IN ('pending', 'shipped', 'delivered', 'cancelled', 'returned'));
    check: |
      SELECT grader.fails($$UPDATE orders SET status = 'lost' WHERE id = 1$$),
             grader.fails($$UPDATE orders SET status = 'Shipped' WHERE id = 1$$),
             grader.fails($$UPDATE orders SET status = 'shipped' WHERE id = 1$$)
    hints:
      - "A CHECK with IN (…) lists the allowed values."
      - "ALTER TABLE orders ADD CONSTRAINT … CHECK (status IN (…))"
      - "ALTER TABLE orders ADD CONSTRAINT valid_status CHECK (status IN ('pending', 'shipped', 'delivered', 'cancelled', 'returned'));"
    explain: |
      Now a typo like `'Shipped'` is rejected at write time, instead of silently creating a sixth status that every GROUP BY report shows as a separate bucket.
keyidea:
  - "Constraints are rules the **database** enforces on every write, from every app, forever. App-code checks get skipped; constraints don't."
  - "`PRIMARY KEY` (unique + not null), `UNIQUE`, `NOT NULL`, `CHECK (condition)`, `REFERENCES other(id)` (foreign key)."
  - "Adding a constraint to existing data fails if any row already breaks it. **Clean first, then constrain.**"
  - "A unique index on an expression, like `lower(email)`, enforces rules plain UNIQUE can't."
reasoning:
  - kind: better
    prompt: |
      Stock must never go negative. Where should that rule live?
    choices:
      - text: "In the web app, before it sends the UPDATE."
        why: |
          Every other writer (an admin script, a second service, a manual SQL fix) skips it. And two app requests at once can both pass the check.
      - text: "In the database: `CHECK (stock >= 0)`"
        correct: true
        why: |
          Enforced on **every** write from every client, inside the transaction, with no race. The app can still check first for a friendly message, but the database is the guarantee.
      - text: "In a nightly job that fixes negative values."
        why: "For up to a day, wrong data is visible and acted on, and \"fixing\" it guesses what the value should have been."
    takeaway: |
      Rules that must always hold belong in **constraints**. App checks are for user experience; constraints are for truth.
---
## Why

Level 1 to 3 kept cleaning messy data: cities typed five ways, a duplicate customer, negative-looking values, doubled payments. Every one of those got **into** the database because nothing stopped it. Cleaning in every query forever is expensive and easy to forget. It's far cheaper to **reject bad data at the door**.

## What

A **constraint** is a rule attached to a table. Postgres checks it on every INSERT and UPDATE and rejects the whole statement if any row would break it.

| Constraint | Rule |
|---|---|
| `NOT NULL` | a value is required |
| `UNIQUE` / unique index | no two rows share the value |
| `PRIMARY KEY` | unique + not null: the row's identity |
| `REFERENCES t(id)` | must point to an existing row (foreign key) |
| `CHECK (expr)` | any condition on the row: `stock >= 0`, `status IN (…)` |

> **Mental model:** a column type says what *kind* of value fits; a constraint says which values are *allowed*. Together they're the database's immune system.


```viz
type: steps
steps:
  - caption: "Three updates arrive. A CHECK (stock >= 0) rule sits on the table."
    tables: [{name: incoming writes, cols: [product, "new stock"], rows: [[Yoga Mat, 12], [Cricket Bat, -1], [Sunglasses, 0]]}]
  - caption: "Every write is checked against the rule. The one that breaks it is rejected; the others go through."
    tables:
      - {name: incoming writes, cols: [product, "new stock"], rows: [[Yoga Mat, 12], [Cricket Bat, -1], [Sunglasses, 0]], highlight: [0, 2], drop: [1]}
      - {name: products, cols: [name, stock], rows: [[Yoga Mat, 12], [Cricket Bat, 30], [Sunglasses, 0]], highlight: [0, 2]}
```

## How

```sql
ALTER TABLE products ADD CONSTRAINT stock_not_negative CHECK (stock >= 0);
ALTER TABLE customers ALTER COLUMN name SET NOT NULL;
CREATE UNIQUE INDEX customers_email_unique ON customers (lower(email));
```

In lessons every change is rolled back after each run, so experiment freely.

## Gotcha

`ALTER TABLE … ADD CONSTRAINT` checks **all existing rows** first. If one already breaks the rule, the constraint isn't added, and in production that scan also locks a big table. Find the violators with a query first, fix them, then add the rule.
