---
title: Files, formats and databases
module: 3
minutes: 8
keyidea:
  - Data is shared in **formats**. CSV is a table as text, JSON is nested records as text.
  - A **database** is software that stores data safely, enforces rules and answers questions, even with many users at once.
  - '**Relational databases** (Postgres, MySQL) store tables that point to each other with keys, and are queried with **SQL**.'
reasoning:
  - kind: tool
    prompt: |
      A startup keeps all its orders in one big JSON file on its server. Two staff members save changes at the same time. What is the real risk, and what removes it?
    choices:
      - text: "The file gets too big. Compress it."
        why: Size isn't the main danger. Compression doesn't stop two writers from overwriting each other.
      - text: "One save overwrites the other and orders are silently lost. A database handles concurrent writes safely with transactions."
        correct: true
        why: |
          Both people load the file, change their part and save the whole file back. The second save erases the first one's changes. A database writes changes, not whole files, and its transactions guarantee each change is applied completely or not at all.
      - text: "JSON can't store numbers accurately. Switch to CSV."
        why: Both formats are text; neither solves concurrent writes.
    takeaway: |
      Files are fine for moving data around. Shared data that many people change belongs in a database.
video:
  why:
    - show: "Final, final two, really final"
      say: "We've all got a folder with report final, report final two, and report really final. And which one's the right one? Now imagine that, but it's everyone's bank balance."
    - show: "Programs end, data must not"
      say: "Programs end and computers restart, but the data has to survive. And people on different machines need the same data. So it gets written down, in a file, or a database."
  how:
    - show: "Formats are agreements"
      say: "Formats are agreements for writing data down. CSV is a table as text, one line per row. JSON is records that can nest, the language of web APIs."
      code: |
        order_id,city,amount
        1001,Mumbai,499
    - show: "Two people, one file"
      say: "Now picture two staff members editing the same file. Both load it, both change their part, both save the whole file. The second save quietly erases the first."
    - show: "What a database adds"
      say: "A database owns the data. It enforces rules, handles many writers safely with transactions, answers questions fast, and recovers after a crash. And relational databases are asked questions in SQL."
    - show: "When a plain file is perfect"
      say: "I don't want you to think files are bad. If you're sending someone a list, a simple file is perfect. Everyone can open it. You don't need a database to share a shopping list."
  recap:
    - show: "Files move data"
      say: "Files are fine for moving data around."
    - show: "Databases protect shared data"
      say: "But data that many people change belongs in a database, which protects it and answers questions about it."
    - show: "How many hands?"
      say: "So ask how many hands will touch it. One pair? A file's fine. Lots of hands, all day long? Then let a database look after it."
---
## Why

Programs end, computers restart, and people on different machines need the same data. So data has to be **written down** somewhere: a file or a database. Knowing which one, and in what format, saves you from the classic disasters: lost updates, broken imports and "which version is correct?".

```guess
q: "Two people open the same file, both change something, both save. What happens?"
options:
  - "Both changes are in it"
  - "The second save overwrites the first"
  - "The computer asks both of them"
answer: 1
why: "Nobody gets an error, and the first change is gone. Databases were built to prevent exactly this."
```

## What

**Formats** are agreements for writing data as text or bytes:

- **CSV:** a table as text. One line per row, values separated by commas. Every spreadsheet can open it.
  ```
  order_id,city,amount
  1001,Mumbai,499
  ```
- **JSON:** records that can nest, the language of web APIs.
  ```
  {"order_id": 1001, "city": "Mumbai", "items": [{"sku": "milk", "qty": 2}]}
  ```

A **database** is a program that owns the data and lets others ask for it. It:

- **enforces rules** (this column must be a number, every order must point to a real customer),
- **handles many users at once** without losing changes (transactions),
- **answers questions** quickly (indexes and a query language),
- **survives crashes** (it writes a log before changing data, so it can recover).

## How

**Relational databases** store data in tables that point to each other. An order doesn't copy the customer's name; it stores `customer_id`, which points to one row in `customers`. Change the customer's name once, and every order sees it.

You ask questions in **SQL** by describing the result you want:

```
SELECT city, COUNT(*) FROM orders GROUP BY city;
```

The database works out *how* to get it. That's exactly what the SQL course on Day Zero teaches, from first principles.

There are other kinds of database (document, key-value, graph), each good at a different question. The System Design course covers when to pick which.

## Gotcha

CSV looks simple and isn't. A city name with a comma ("Bengaluru, KA") breaks naive parsing unless it's quoted, and Excel will happily turn the product code "1-12" into a date. When importing data, always check a few rows by hand.
