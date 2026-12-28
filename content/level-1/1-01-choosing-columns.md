---
level: 1
title: Choosing columns (and naming them)
example: |
  SELECT name AS customer, city
  FROM customers;
predict:
  question: "`SELECT * FROM products` returns 24 rows. If you choose fewer **columns**, how many **rows** will this return?"
  sql: |
    SELECT name FROM products;
  kind: rowcount
exercises:
  - prompt: |
      Marketing is building a price list. They want each product's **name and price**: nothing else.
    solution: |
      SELECT name, price FROM products;
    hints:
      - "Replace * with the columns you want."
      - "Columns are separated by commas: SELECT a, b FROM ..."
      - "SELECT name, price FROM products;"
    explain: |
      `SELECT name, price` keeps two columns; every row is still there. Columns come out in the order you list them.
  - prompt: |
      The category manager wants the catalogue grouped visually: **category first, then name**.
    solution: |
      SELECT category, name FROM products;
    hints:
      - "Column order in the output = order in your SELECT list."
      - "List category before name."
      - "SELECT category, name FROM products;"
    explain: |
      Same data, different column order. The grader checks the order of columns: just like a human reading a report would.
  - prompt: |
      The growth team wants every customer's **email and signup_date**, in that order.
    solution: |
      SELECT email, signup_date FROM customers;
    hints:
      - "Which table holds signup dates? Check Schema."
      - "SELECT email, signup_date FROM ..."
      - "SELECT email, signup_date FROM customers;"
    explain: |
      Notice some emails are empty (`NULL`). That's real data; Level 1 has a whole lesson on it.
keyidea:
  - "`SELECT a, b` chooses **columns**; it never removes **rows**."
  - Output column order = the order you list them.
  - "`AS` renames an output column (an *alias*). It changes the label, not the data."
  - "Select only what you need: faster, clearer, and safer for private data like emails."
reasoning:
  - kind: concept
    prompt: |
      Code reviews keep flagging `SELECT *` in production queries. What's the strongest reason?
    choices:
      - text: It's slower to type.
        why: Typing isn't the cost.
      - text: "It reads and ships columns nobody uses, can leak private data (emails), and silently changes shape when someone adds a column."
        correct: true
        why: |
          Extra columns cost I/O and network, private columns end up in logs and screens, and code that depends on column positions breaks when the table changes. Name the columns you need.
      - text: "`*` is deprecated in Postgres."
        why: It's fully supported and great for exploring. The concern is production code.
    takeaway: |
      `SELECT *` for **exploring**; named columns for **anything that ships**.
video:
  why:
    - show: "Just names and cities, please"
      say: "Picture your first week. Marketing messages you: can you send me our customers' names and cities? So you type select star, export everything, and hit send. And you've just emailed two hundred email addresses to people who never asked for them."
    - show: "Ask for what the question needs"
      say: "It's such a small habit, but it matters. Pull only the columns the question needs. It's faster, it's easier to read, and nobody's private details end up in the wrong inbox."
  how:
    - show: "Select is your shopping list"
      say: "So think of select as a shopping list. You write down the columns you want, separated by commas, in the order you want to see them. Same rows, fewer columns."
      code: |
        SELECT name, city FROM customers;
    - show: "Rename things for humans"
      say: "And you can rename a column on the way out, using as. Because, honestly, nobody outside your team knows what created at means. Signed up on? Everyone gets that."
    - show: "Two kinds of quotes"
      say: "One thing that trips up nearly everybody. Single quotes mean a piece of text, like Mumbai. Double quotes mean a name, like a column title. Mix them up and Postgres gets very confused, and the error won't be kind about it."
  recap:
    - show: "Star is for exploring"
      say: "So use select star when you're poking around, getting to know a table. The moment somebody else will read the result, name your columns."
---
## Why

`SELECT * FROM customers` dumps names, emails, cities and dates. Marketing only needs names and cities for a city-wise campaign. Pulling emails they don't need is slower, noisier, and a privacy risk. Ask for **exactly the columns** the question needs.

## What

The `SELECT` list says **which columns** to return and **in what order**.

`AS` gives an output column a new name, called an **alias**. It's a label for the report: the table itself is unchanged.

> **Mental model:** `SELECT` is a pair of scissors that cuts columns out of each row. It cuts **vertically** (columns), never horizontally (rows). Removing rows is `WHERE`'s job.


```viz
type: steps
steps:
  - caption: "SELECT * returns every column of every row."
    say: "Here's select star. Every row, and every single column."
    tables: [{name: products, cols: [id, name, category, price, cost, stock], rows: [[1, Wireless Earbuds, Electronics, 2499, 1400, 120], [7, Cotton T-Shirt, Fashion, 499, 180, 500], [16, Yoga Mat, Sports, 799, 290, 200]]}]
  - caption: "SELECT name, price cuts the table vertically: same rows, only the columns you asked for, in the order you listed them."
    say: "And here we ask for just two columns. Notice, we haven't lost any rows. We've only cut away what we didn't need."
    tables: [{name: "SELECT name, price", cols: [name, price], rows: [[Wireless Earbuds, 2499], [Cotton T-Shirt, 499], [Yoga Mat, 799]], highlight: [0, 1, 2]}]
```

## How

```sql
SELECT name, city FROM customers;              -- two columns
SELECT name AS customer, city FROM customers;   -- header says "customer"
```

Execution order reminder: `FROM` gets every row first, then `SELECT` cuts each one down.

## Gotcha

Quotes mean different things in SQL:

- `'single quotes'` = a **text value**: `'Mumbai'`
- `"double quotes"` = a **name** (column/alias): `AS "Customer Name"`, needed when a name has spaces or capitals.

`SELECT name AS 'Customer Name'` is an error, and `WHERE city = "Mumbai"` looks for a *column* called Mumbai. Mixing these up is the #1 beginner error.
