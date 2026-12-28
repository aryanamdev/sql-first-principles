---
level: 0
title: A query is a question (and the order Postgres reads it)
example: |
  SELECT name, price
  FROM products
  WHERE category = 'Sports'
  ORDER BY price DESC
  LIMIT 3;
predict:
  question: "ShopKart has 4 Sports products. How many rows does the example return?"
  sql: |
    SELECT name, price FROM products WHERE category = 'Sports' ORDER BY price DESC LIMIT 3;
  kind: rowcount
exercises:
  - prompt: |
      Finance asks: *"Show me every payment we've received."* Which table answers that? Show all of it.
    solution: |
      SELECT * FROM payments;
    hints:
      - "Translate first: which noun is the question about?"
      - "Payments live in the payments table."
      - "SELECT * FROM payments;"
    explain: |
      The question's noun (*payments*) told you the table. That's always step one: **FROM what?**
  - prompt: |
      The category manager liked the example but wants it for **Electronics**: the 3 most expensive Electronics products, name and price, most expensive first. Edit the example.
    solution: |
      SELECT name, price FROM products WHERE category = 'Electronics' ORDER BY price DESC LIMIT 3;
    ordered: true
    hints:
      - "Only one piece of the example needs to change."
      - "Change the text inside WHERE category = '...'."
      - "SELECT name, price FROM products WHERE category = 'Electronics' ORDER BY price DESC LIMIT 3;"
    explain: |
      - `FROM products`: start with every product.
      - `WHERE category = 'Electronics'`: keep only electronics.
      - `SELECT name, price`: keep two columns.
      - `ORDER BY price DESC`: most expensive first.
      - `LIMIT 3`: keep the first three.
keyidea:
  - "Every query answers: **which table? which rows? which columns? what order? how many?**"
  - "You **write** `SELECT … FROM … WHERE … ORDER BY … LIMIT`."
  - "Postgres **runs** it as FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT."
  - "Translate the English question into those parts *before* typing."
reasoning:
  - kind: bug
    prompt: |
      This fails with *column "p" does not exist*. The alias is right there in SELECT. Why can't WHERE see it?
    sql: SELECT name, price AS p FROM products WHERE p > 1000;
    fails: true
    choices:
      - text: "Postgres runs **WHERE before SELECT**. When WHERE runs, the alias `p` hasn't been created yet."
        correct: true
        sql: SELECT name, price AS p FROM products WHERE price > 1000;
        rows: 15
        why: |
          Logical order: FROM → WHERE → SELECT → ORDER BY. Repeat the expression in WHERE (or use a subquery/CTE). ORDER BY runs after SELECT, so it **can** use aliases.
      - text: Aliases only work with double quotes.
        why: Unquoted lower-case aliases work fine; the issue is timing, not quoting.
      - text: "`p` is a reserved word."
        why: It isn't; the same error appears with any alias name.
    takeaway: |
      Most "why doesn't this work?" moments are explained by the **run order**: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.
video:
  why:
    - show: "Nobody asks for SQL"
      say: "Nobody at work ever asks you for a SQL query. They ask a question. What are our three most expensive sports products?"
    - show: "Your real job is translation"
      say: "So your real job isn't typing SQL. It's translation. Turning a fuzzy question into a precise one. Which table? Which rows? Which columns? In what order? How many?"
  how:
    - show: "Five questions, five clauses"
      say: "Each of those questions maps to one clause. From picks the table. Where picks the rows. Select picks the columns. Order by sorts. Limit cuts it down."
      code: |
        SELECT name, price
        FROM products
        WHERE category = 'Sports'
        ORDER BY price DESC
        LIMIT 3;
    - show: "Written order is not run order"
      say: "Now, the twist. You write select first, but the database runs from first. It finds the table, filters the rows, and only then picks columns. Keep that run order in your head, and most confusing errors start making sense."
  recap:
    - show: "Translate before you type"
      say: "Translate the question first: table, rows, columns, order, how many."
    - show: "FROM, WHERE, SELECT, ORDER BY, LIMIT"
      say: "And the database runs from, then where, then select, then order by, then limit."
    - show: "Practise on your friends"
      say: "Next time a friend asks you to recommend a film, translate it. Which table, which rows, sorted by what, how many? It's a silly game, and it works."
---
## Why

Nobody at ShopKart asks for "a SQL query". They ask: *"What are our 3 priciest sports products?"* Your real job is **translation**: from a fuzzy English question to a precise one the database can answer.

## What

Almost every question breaks into the same parts:

| Question part | SQL clause | Example |
|---|---|---|
| About what? | `FROM` | products |
| Which ones? | `WHERE` | only Sports |
| Show what? | `SELECT` | name and price |
| In what order? | `ORDER BY` | most expensive first |
| How many? | `LIMIT` | 3 |

Here's the twist: you **write** `SELECT` first, but Postgres **runs** it almost last. The logical order is:

**FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT**

```viz
type: pipeline
steps:
  - ["FROM products", "all 24 products are loaded"]
  - ["WHERE category = 'Sports'", "only the 4 Sports products survive"]
  - ["SELECT name, price", "each row is cut down to 2 columns"]
  - ["ORDER BY price DESC", "the 4 rows are sorted, most expensive first"]
  - ["LIMIT 3", "only the first 3 are kept"]
```

> **Mental model:** an assembly line. `FROM` dumps the whole table onto the belt. `WHERE` throws rows off. `SELECT` cuts each row down to the columns you want. `ORDER BY` sorts what's left. `LIMIT` keeps the first few. (`GROUP BY`/`HAVING` come in Level 2.)

Keep this order in mind for the rest of the course: it explains most "why doesn't this work?" moments.

## How

The example on the right, read in execution order:

1. `FROM products`: all 24 products.
2. `WHERE category = 'Sports'`: the 4 sports products.
3. `SELECT name, price`: just those two columns.
4. `ORDER BY price DESC`: highest price first (`DESC` = descending).
5. `LIMIT 3`: the first 3.

Don't worry about writing each clause yet; Level 1 covers them one at a time. For now, just run it and change things.

## Gotcha

Because `SELECT` runs **after** `WHERE`, a name you invent in `SELECT` (an alias) doesn't exist yet while `WHERE` runs:

```sql
SELECT price - cost AS margin FROM products WHERE margin > 1000;  -- error
```

`WHERE` can't see `margin`; it hasn't been made yet. The execution order explains the error.
