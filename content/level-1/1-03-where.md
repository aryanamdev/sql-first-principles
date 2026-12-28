---
level: 1
title: Filtering rows with WHERE
example: |
  SELECT id, status, ordered_at
  FROM orders
  WHERE status = 'cancelled';
predict:
  question: "This uses **double** quotes around cancelled. Will it run?"
  sql: |
    SELECT * FROM orders WHERE status = "cancelled";
  kind: error
exercises:
  - prompt: |
      The warehouse needs to reorder: list the **name** of every product that is **out of stock** (stock is 0).
    solution: |
      SELECT name FROM products WHERE stock = 0;
    hints:
      - "Filter rows with WHERE <condition>."
      - "The condition compares the stock column with 0."
      - "SELECT name FROM products WHERE stock = 0;"
    explain: |
      `WHERE stock = 0` is checked on every row; only rows where it's **true** survive to `SELECT`.
  - prompt: |
      The premium team wants products priced **above 3000**: show **name and price**.
    solution: |
      SELECT name, price FROM products WHERE price > 3000;
    hints:
      - "Greater than is >."
      - "Numbers don't need quotes."
      - "SELECT name, price FROM products WHERE price > 3000;"
    explain: |
      `>` is strictly greater: a product priced exactly 3000 would be excluded. Use `>=` to include it.
  - prompt: |
      Ops wants every order that is **not delivered**: show **id and status**.
    solution: |
      SELECT id, status FROM orders WHERE status <> 'delivered';
    hints:
      - "'Not equal' in SQL is <> (or !=)."
      - "Text values go in single quotes."
      - "SELECT id, status FROM orders WHERE status <> 'delivered';"
    explain: |
      `<>` is standard SQL for "not equal". Postgres also accepts `!=`.
keyidea:
  - "`WHERE` keeps only rows where the condition is **true**."
  - "It runs right after `FROM`, **before** `SELECT`, so it filters rows, then `SELECT` picks columns."
  - "Comparisons: `=  <>  <  >  <=  >=`."
  - Text goes in single quotes and is matched **exactly**, case included.
reasoning:
  - kind: bug
    prompt: |
      Merchandising asks for Electronics products. This returns **0 rows**, though there are 6. Why?
    sql: SELECT name FROM products WHERE category = 'electronics';
    rows: 0
    choices:
      - text: "Text comparison is **case-sensitive**: 'electronics' is not equal to 'Electronics'."
        correct: true
        sql: SELECT name FROM products WHERE category = 'Electronics';
        rows: 6
        why: |
          `=` compares exactly. Match the stored spelling, or normalise both sides (`lower(category) = 'electronics'`) when the data is messy.
      - text: WHERE can't compare text columns.
        why: It can; the comparison ran and found no exact match.
      - text: Single quotes should be double quotes.
        why: Double quotes mean a column name. Single quotes are right for text.
    takeaway: |
      0 rows with no error usually means the condition is **too exact**: check case, spaces and spelling in the data.
video:
  why:
    - show: "Fifteen hundred orders, and one job"
      say: "The ops team wants to call back everyone whose order got cancelled. You've got fifteen hundred orders. Are you going to scroll? Please don't."
    - show: "Keep only the rows that match"
      say: "What you want is a doorman. Someone who stands at the entrance, looks at each row, and asks one question. Are you cancelled? Yes, come in. No, sorry. That doorman is called where."
  how:
    - show: "One rule, checked on every row"
      say: "You write the rule after where. Status equals cancelled. Notice the single quotes, because cancelled is a piece of text."
      code: |
        SELECT * FROM orders WHERE status = 'cancelled';
    - show: "It takes you literally"
      say: "And the doorman is very, very literal. Ask for Cancelled with a capital C, and you get nothing. Zero rows, no error. Because in the data, it's written in small letters."
  recap:
    - show: "Zero rows is a clue"
      say: "So here's a habit for life. When a filter gives you nothing, don't report that there's nothing. First go and look at what the values actually look like."
---
## Why

There are 1,500 orders. Ops doesn't want to scroll through all of them; they want the **cancelled** ones, to call those customers back. You need to keep only the rows that match a rule.

## What

`WHERE` holds a **condition**: an expression that's true or false for each row. Postgres checks it row by row and keeps only the rows where it's **true**.

Comparison operators:

| Operator | Meaning |
|---|---|
| `=` | equal |
| `<>` or `!=` | not equal |
| `<` `>` | less / greater than |
| `<=` `>=` | less / greater or equal |

```viz
type: filter
condition: "price > 2000"
table:
  name: products
  cols: [id, name, price]
  rows:
    - [1, Wireless Earbuds, 2499]
    - [7, Cotton T-Shirt, 499]
    - [2, Smartwatch, 5999]
    - [16, Yoga Mat, 799]
    - [17, Cricket Bat, 3299]
results: [true, false, true, false, true]
```

> **Mental model:** `WHERE` is a bouncer at the door. Every row is asked the same question; only rows that answer **yes** get in. Remember the assembly line: FROM → **WHERE** → SELECT: the bouncer works before the scissors.

## How

```sql
SELECT id, status, ordered_at FROM orders WHERE status = 'cancelled';
SELECT name, price FROM products WHERE price >= 2000;
```

You can filter on a column you don't `SELECT`. `WHERE` sees the full row, because it runs first.

## Gotcha

Text matching is **exact**, including capital letters:

```sql
WHERE status = 'Cancelled'   -- 0 rows. The data says 'cancelled'.
```

In messy real data, like ShopKart's `customers.city` with `Mumbai`, `mumbai` and `MUMBAI `, an exact match silently misses rows. You'll learn to handle that in *Cleaning text*.
