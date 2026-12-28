---
level: 4
title: "INSERT, UPDATE, DELETE: changing data"
example: |
  INSERT INTO products (name, category, price, cost, stock)
  VALUES ('Desk Organiser', 'Home', 699, 240, 80)
  RETURNING id, name, price;
predict:
  question: "RETURNING shows the rows a statement changed. How many rows does this UPDATE return?"
  sql: |
    UPDATE products SET stock = stock + 10
    WHERE category = 'Sports'
    RETURNING id, stock;
  kind: rowcount
exercises:
  - prompt: |
      Merchandising is launching a **Smart Bulb**: category `Electronics`, price **899**, cost **400**, stock **250**. Add it.
    solution: |
      INSERT INTO products (name, category, price, cost, stock)
      VALUES ('Smart Bulb', 'Electronics', 899, 400, 250);
    check: |
      SELECT name, category, price, cost, stock FROM products WHERE name = 'Smart Bulb'
    hints:
      - "INSERT INTO table (columns) VALUES (values)."
      - "Don't give an id: it's serial, so Postgres assigns the next one."
      - "INSERT INTO products (name, category, price, cost, stock) VALUES ('Smart Bulb', 'Electronics', 899, 400, 250);"
    explain: |
      Always list the columns. `INSERT INTO products VALUES (…)` depends on the table's column order and breaks the day someone adds a column.
  - prompt: |
      Fashion prices go up **10%**, rounded to 2 decimals. Update every Fashion product.
    solution: |
      UPDATE products SET price = round(price * 1.10, 2) WHERE category = 'Fashion';
    check: |
      SELECT id, price FROM products ORDER BY id
    hints:
      - "UPDATE table SET column = new_value WHERE which_rows."
      - "The new value can use the old one: price * 1.10."
      - "UPDATE products SET price = round(price * 1.10, 2) WHERE category = 'Fashion';"
    explain: |
      The check looks at **every** product, so it would also catch an UPDATE that forgot its WHERE and raised every price.
  - prompt: |
      Ops wants to purge **pending** orders placed **before 1 December 2024** (they'll never ship), together with their order lines.
    solution: |
      DELETE FROM order_items
      WHERE order_id IN (SELECT id FROM orders WHERE status = 'pending' AND ordered_at < '2024-12-01');
      DELETE FROM orders WHERE status = 'pending' AND ordered_at < '2024-12-01';
    check: |
      SELECT (SELECT count(*) FROM orders), (SELECT count(*) FROM order_items),
             (SELECT count(*) FROM orders WHERE status = 'pending')
    hints:
      - "Deleting the orders first fails: order_items still point to them (foreign key)."
      - "Delete the children (order_items) first, using a subquery to find the right order ids, then the orders."
      - "DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE status = 'pending' AND ordered_at < '2024-12-01'); DELETE FROM orders WHERE …;"
    explain: |
      Foreign keys protect you from orphaned rows: children must go first. (A schema can say `ON DELETE CASCADE` to do this automatically, convenient but dangerous: one DELETE can silently remove thousands of rows.)
keyidea:
  - "`INSERT INTO t (cols) VALUES (…)` or `INSERT INTO t (cols) SELECT …` (copy query results in)."
  - "`UPDATE t SET col = expr WHERE …` and `DELETE FROM t WHERE …`. **No WHERE = every row.**"
  - "`RETURNING …` shows exactly what changed. Run the WHERE as a SELECT first to preview."
  - "Foreign keys make you delete children before parents (or declare ON DELETE CASCADE)."
reasoning:
  - kind: concept
    prompt: |
      You need to fix prices for one category in production. What's the safest workflow?
    choices:
      - text: Write the UPDATE and run it; you can fix mistakes later.
        why: Without a WHERE check, one typo updates every row, and "later" might mean restoring a backup.
      - text: "Write the **SELECT** with the same WHERE first, check the rows and count, then turn it into the UPDATE inside a transaction and confirm the affected count before COMMIT."
        correct: true
        why: |
          The SELECT proves the WHERE picks exactly the right rows. The transaction lets you ROLLBACK if "UPDATE 412" appears when you expected 6.
      - text: Delete the rows and re-insert them with new prices.
        why: More steps, more risk, and it breaks anything referencing those rows.
    takeaway: |
      **SELECT first, then write**, inside a transaction, and check the row count before COMMIT.
video:
  why:
    - show: "Every price in the shop"
      say: "There's a story that happens somewhere every year. Someone wants to raise one product's price by ten percent. They highlight the first line of their query, forget the second, and press run. The whole catalogue just got ten percent more expensive."
    - show: "Reading is safe. Writing isn't."
      say: "Up to now, the worst you could do was get a wrong answer. From here on, you can change things. So we're going to learn a calm, slightly boring routine, and use it every time."
  how:
    - show: "Look first"
      say: "Step one. Write it as a select. Same where, same rows. Look at what comes back, and count it. Is that what you expected?"
      code: |
        SELECT id, price FROM products WHERE id = 7;
    - show: "Then change it"
      say: "Step two. Turn it into an update, with exactly the same where. And read the message it gives you. Update one. If it says update two hundred, you want to know that right now."
      code: |
        UPDATE products SET price = price * 1.1
        WHERE id = 7 RETURNING *;
    - show: "Leave yourself a way back"
      say: "And step three, for anything that scares you. Say begin first. Then nothing is final until you say commit. If it looks wrong, roll back, breathe, and nobody ever needs to know."
  recap:
    - show: "Slow is fine here"
      say: "Good engineers aren't the ones who type fast. They're the ones who pause before pressing enter on an update."
---
## Why

Until now, every query only **read**. Real systems also write: a new product launches, prices change, stale orders are purged. Writing is where the scary mistakes live: an UPDATE without WHERE has repriced entire catalogues in real companies. So we learn it the safe way: preview, change, verify.

## What

Three statements change data:

| Statement | Does | Shape |
|---|---|---|
| `INSERT` | adds rows | `INSERT INTO t (a, b) VALUES (1, 2)` |
| `UPDATE` | changes columns of matching rows | `UPDATE t SET a = a + 1 WHERE …` |
| `DELETE` | removes matching rows | `DELETE FROM t WHERE …` |

`WHERE` works exactly like in SELECT. `RETURNING` (Postgres) makes any of them return the affected rows, like a SELECT.

> **Mental model:** UPDATE and DELETE are a SELECT that acts on what it finds. Write the SELECT first, check the rows, then swap the first line.


```viz
type: steps
steps:
  - caption: "The starting table."
    say: "Here's where we begin."
    tables: [{name: products, cols: [id, name, price], rows: [[7, Cotton T-Shirt, 499], [8, Denim Jacket, 2999], [26, Old Poster, 99]]}]
  - caption: "INSERT adds a row."
    say: "Insert adds one new row at the end."
    tables: [{name: products, cols: [id, name, price], rows: [[7, Cotton T-Shirt, 499], [8, Denim Jacket, 2999], [26, Old Poster, 99], [27, Smart Bulb, 899]], highlight: [3]}]
  - caption: "UPDATE … SET price = round(price * 1.10, 2) WHERE category = 'Fashion' changes only the matching rows."
    say: "Update changes a price, but only where it says Fashion. Everything else is left alone."
    tables: [{name: products, cols: [id, name, price], rows: [[7, Cotton T-Shirt, 548.9], [8, Denim Jacket, 3298.9], [26, Old Poster, 99], [27, Smart Bulb, 899]], highlight: [0, 1]}]
  - caption: "DELETE … WHERE id = 26 removes one row. Without the WHERE, it would remove them all."
    say: "And delete removes one row. Just one. Now imagine we'd forgotten to say which one."
    tables: [{name: products, cols: [id, name, price], rows: [[7, Cotton T-Shirt, 548.9], [8, Denim Jacket, 3298.9], [26, Old Poster, 99], [27, Smart Bulb, 899]], drop: [2]}]
```

## How

```sql
-- 1. Preview
SELECT id, price FROM products WHERE category = 'Fashion';
-- 2. Change, and see what changed
UPDATE products SET price = round(price * 1.10, 2)
WHERE category = 'Fashion'
RETURNING id, price;
```

## Gotcha

`UPDATE products SET price = price * 1.1;` with the WHERE line accidentally not selected in your editor updates **every row**, and Postgres doesn't ask "are you sure?". In production, run risky writes inside a transaction (`BEGIN; … check …; COMMIT;`), which is exactly the next-but-one lesson.
