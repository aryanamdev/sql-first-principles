---
level: 0
title: What a database is (and why not a spreadsheet)
example: |
  SELECT * FROM products;
predict:
  question: Table names must match exactly. Will this query run?
  sql: |
    SELECT * FROM product;
  kind: error
exercises:
  - prompt: |
      The support team wants to look at **every customer** ShopKart has. Show the whole `customers` table.
    solution: |
      SELECT * FROM customers;
    hints:
      - "Same shape as the example: only the table changes."
      - "The pattern is SELECT * FROM <table>; and the table is customers."
      - "SELECT * FROM customers;"
    explain: |
      - `SELECT *`: give me every column.
      - `FROM customers`: from the customers table.
      - No filter, so you get every row: one per customer.
  - prompt: |
      Ops wants the raw list of **every order** ever placed. Show the whole `orders` table.
    solution: |
      SELECT * FROM orders;
    hints:
      - "Which table holds orders? Open Schema (top right) if unsure."
      - "SELECT * FROM <table>;"
      - "SELECT * FROM orders;"
    explain: |
      One row per order. Notice `customer_id`: an order doesn't copy the customer's name, it *points* to a row in `customers`. That's what makes it a *relational* database.
keyidea:
  - A **database** is a set of strict tables managed by software that enforces rules and answers questions.
  - '**SQL** is how you ask: you describe *what* you want, the database figures out *how* to get it.'
  - '`SELECT * FROM t;` means "every column, every row of table t".'
  - "Names must match exactly: `product` is not `products`."
reasoning:
  - kind: concept
    prompt: |
      A founder says: *"Our order spreadsheet works fine. Why move to a database?"* Which reason matters most once the business grows?
    choices:
      - text: Databases look more professional.
        why: Appearance isn't the problem a database solves.
      - text: "The database **enforces rules** on every write (types, required fields, valid references), lets many people write safely at once, and answers questions with queries instead of manual filtering."
        correct: true
        why: |
          A spreadsheet accepts "two" in a quantity column and lets two people overwrite each other. A database rejects bad data at the door and keeps concurrent edits safe; SQL turns hour-long filtering into a one-line question.
      - text: Spreadsheets can't hold more than a few hundred rows.
        why: They hold millions. The limit is trust and safety, not size.
      - text: Databases are always faster for every task.
        why: For a quick one-off look at 50 rows a spreadsheet is fine. The win is correctness and scale over time.
    takeaway: |
      A database is valuable because it **protects** data (rules, concurrency) and **answers questions** about it, not because it stores rows.
video:
  why:
    - show: "Every business starts with a spreadsheet"
      say: "Almost every business starts the same way. One spreadsheet, one row per order. And honestly? For a while, it works."
    - show: "Then it breaks, quietly"
      say: "Then two people edit it at the same time, and one overwrites the other. Someone types the word two into a number column, and every total after it is wrong. Nobody gets an error. The numbers are just quietly broken."
    - show: "Holding data is not the hard part"
      say: "So here's the first principle. Storing data is easy. Any file can do that. The hard part is protecting it, and asking it questions. That's exactly what a database is for."
  how:
    - show: "Your first question"
      say: "In a database, you don't scroll and filter. You ask. This line says: give me every column, from the products table. That's it. The database does the work."
      code: SELECT * FROM products;
    - show: "Describe the result, not the steps"
      say: "Notice what you didn't say. No loops, no step by step instructions. You describe the result you want, and the database figures out how to get it. That idea runs through all of SQL."
    - show: "Try saying it out loud"
      say: "So let's read that line the way you'd say it. From the products, show me everything. If you can say it, you're most of the way to writing it."
  recap:
    - show: "A database protects data"
      say: "A database enforces rules on every write, so bad data never gets in."
    - show: "And answers questions"
      say: "And it answers questions in SQL, where you describe what you want, not how to find it."
    - show: "You've already started"
      say: "And that's it. You've read your first query. It wasn't so bad, was it?"
---
## Why

ShopKart, an online store, started with a spreadsheet: one row per order. It worked, until:

- Two people edited the same sheet and one overwrote the other's work.
- Someone typed `two` in the quantity column, and every total after that broke.
- The founder asked *"how much did Pune customers spend in March?"* and someone spent an hour filtering and scrolling.
- The sheet hit 1,500 orders, 3,750 order lines and 1,178 payments across tabs, and became too slow to open.

A spreadsheet holds data but doesn't **protect** it or **answer questions** about it. A database does both.

## What

A **database** is a collection of **tables**, managed by software (a *DBMS*; here, Postgres) that:

1. **Enforces rules**: a quantity must be a number; an order must belong to a real customer.
2. **Lets many people read and write safely** at the same time.
3. **Answers questions** you ask in a language called **SQL**.

> **Mental model:** a database is a set of very strict spreadsheets that know how they relate to each other, and instead of clicking around, you *ask* them questions.

SQL is **declarative**: you describe the result you want, not the steps to get it. You never say "loop over every row"; you say "give me the rows where…".


```viz
type: steps
steps:
  - caption: "A spreadsheet accepts anything. One typo, 'two' in a number column, and every total after it breaks."
    say: "Here's our spreadsheet, and it accepts absolutely anything. Someone types a word where a number should be, and every total after that is quietly wrong."
    tables: [{name: orders sheet, cols: [order, customer, city, quantity], rows: [[101, Asha, Pune, 2], [102, Dev, Delhi, two], [103, Asha, pune, 1]], highlight: [1, 2]}]
  - caption: "A database splits facts into tables and enforces types: the bad row is rejected at the door."
    say: "A database won't let that happen. Everything has its own table, and the bad row gets turned away at the door."
    tables:
      - {name: customers, cols: [id, name, city], rows: [[7, Asha, Pune], [9, Dev, Delhi]]}
      - {name: orders, cols: [id, customer_id, quantity], rows: [[101, 7, 2], [102, 9, two], [103, 7, 1]], drop: [1]}
  - caption: "Then you ask a question in SQL and the database does the work: how many items did Asha order? 3."
    say: "And then you just ask. How many items did Asha order? And back comes the answer. Three."
    tables: [{name: answer, cols: ["sum(quantity)"], rows: [[3]], highlight: [0]}]
```

## How

The simplest question you can ask is *"show me everything in this table"*:

```sql
SELECT * FROM products;
```

Read it out loud: **select** every column (`*`) **from** the `products` table. Press **Run** on the right and look at what comes back: that's ShopKart's whole catalogue.

The semicolon `;` ends a statement, like a full stop ends a sentence.

## Gotcha

`SELECT *` is perfect for **exploring** a table you don't know. In real production code, avoid it: a real orders table might have 200 million rows and 60 columns. Pulling everything is slow, expensive, and can leak data you didn't need (like emails). Ask only for what you need, next level shows how.
