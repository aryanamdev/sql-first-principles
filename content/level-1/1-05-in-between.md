---
level: 1
title: Lists and ranges with IN and BETWEEN
example: |
  SELECT id, status
  FROM orders
  WHERE status IN ('pending', 'shipped');
predict:
  question: "Is 5 between 1 and 5? Answer `true` or `false`."
  sql: |
    SELECT 5 BETWEEN 1 AND 5;
  kind: value
exercises:
  - prompt: |
      Support wants all **open** orders, meaning **pending, shipped or returned**. Show **id and status** using `IN`.
    solution: |
      SELECT id, status FROM orders WHERE status IN ('pending', 'shipped', 'returned');
    hints:
      - "IN takes a list in parentheses."
      - "Each item is a quoted text value, separated by commas."
      - "WHERE status IN ('pending', 'shipped', 'returned')"
    explain: |
      `IN (...)` is shorthand for `status = 'pending' OR status = 'shipped' OR status = 'returned'`, shorter, and no precedence traps.
  - prompt: |
      The mid-range shelf: products priced **from 1000 to 2000, inclusive**. Show **name and price**.
    solution: |
      SELECT name, price FROM products WHERE price BETWEEN 1000 AND 2000;
    hints:
      - "BETWEEN includes both ends."
      - "WHERE price BETWEEN <low> AND <high>"
      - "SELECT name, price FROM products WHERE price BETWEEN 1000 AND 2000;"
    explain: |
      `BETWEEN 1000 AND 2000` = `price >= 1000 AND price <= 2000`. Both ends are included.
  - prompt: |
      Finance is closing March: every order placed **in March 2024** (anything on 1–31 March, at any time of day). Show **id and ordered_at**.
    solution: |
      SELECT id, ordered_at FROM orders WHERE ordered_at >= '2024-03-01' AND ordered_at < '2024-04-01';
    hints:
      - "ordered_at includes a time of day. Read the Gotcha below."
      - "Use a half-open range: on or after 1 March, and before 1 April."
      - "WHERE ordered_at >= '2024-03-01' AND ordered_at < '2024-04-01'"
    explain: |
      `>= '2024-03-01'` starts at midnight on 1 March; `< '2024-04-01'` stops just before midnight on 1 April. Every moment of March is included, and nothing else. `BETWEEN '2024-03-01' AND '2024-03-31'` would silently drop almost all of 31 March.
keyidea:
  - "`x IN (a, b, c)` = `x = a OR x = b OR x = c`."
  - "`x BETWEEN a AND b` = `x >= a AND x <= b`, **both ends included**."
  - "For timestamps, use **half-open ranges**: `>= start AND < next_start`."
  - "Half-open ranges never overlap and never leave gaps: month after month, they tile perfectly."
reasoning:
  - kind: tool
    prompt: |
      Finance asks for **every order placed in March 2024**. `ordered_at` is a timestamp (date **and** time). Which condition is right?
    choices:
      - text: "`ordered_at BETWEEN '2024-03-01' AND '2024-03-31'`"
        sql: "SELECT count(*) FROM orders WHERE ordered_at BETWEEN '2024-03-01' AND '2024-03-31';"
        why: |
          Looks right, but `'2024-03-31'` means **31 March at 00:00:00**. Every order later that day is silently missed. Run it: fewer orders than the real March total.
      - text: "`extract(month FROM ordered_at) = 3`"
        sql: "SELECT count(*) FROM orders WHERE extract(month FROM ordered_at) = 3;"
        why: |
          Correct today only because this table holds one year. Next year it quietly adds March 2025. And wrapping the column in a function stops Postgres from using an index on `ordered_at`.
      - text: "`ordered_at >= '2024-03-01' AND ordered_at < '2024-04-01'`"
        sql: "SELECT count(*) FROM orders WHERE ordered_at >= '2024-03-01' AND ordered_at < '2024-04-01';"
        correct: true
        why: |
          A **half-open range**: from the first instant of March up to, but not including, the first instant of April. It never misses the last day, never overlaps the next month, and can use an index.
      - text: "`ordered_at::date BETWEEN '2024-03-01' AND '2024-03-31'`"
        why: |
          Gives the right rows, but converts every row's timestamp before comparing, so an index on `ordered_at` can't be used. On a big table that's a full scan for every report.
    takeaway: |
      For time ranges use **start inclusive, end exclusive** on the raw column: `>= start AND < next_start`. It's correct for timestamps and fast.
video:
  why:
    - show: "Three ors is two too many"
      say: "Pending, or shipped, or returned. You could write that as three separate conditions joined with or. It works. It's also long, boring, and one missing bracket away from being wrong."
    - show: "The case of the missing day"
      say: "And for ranges there's between, which looks friendly. Orders between the first of March and the thirty first of March. Lovely. Except you've just lost almost the entire last day."
  how:
    - show: "In is a list"
      say: "So SQL gives you a shorthand. Status in, and then a list. It reads just like you'd say it."
      code: |
        WHERE status IN ('pending', 'shipped', 'returned')
    - show: "Midnight is the culprit"
      say: "Why? Because these are timestamps, and when you write just a date, the database reads it as midnight. So your range stops at the very first second of the thirty first. Every order that day, gone."
    - show: "Start here, stop before there"
      say: "The fix is a habit worth learning by heart. From the first of March, up to but not including the first of April. No gaps, no overlaps, and you never have to remember how many days a month has."
      code: |
        WHERE ordered_at >= '2024-03-01'
          AND ordered_at <  '2024-04-01'
  recap:
    - show: "Between for whole numbers, half open for time"
      say: "So between is fine for prices and quantities. For anything with a clock in it, include the start, exclude the end."
---
## Why

Ops asks for *"pending, shipped or returned orders"*. Three `OR`s is wordy and easy to break with precedence. Finance asks for *"March orders"*: a range. SQL has shorthand for both.

## What

- **`IN (list)`**: true if the value equals **any** item in the list.
- **`BETWEEN low AND high`**: true if `low <= value <= high`. **Both ends included.**

> **Mental model:** `IN` is a guest list, `BETWEEN` is a height bar with two ends.


```viz
type: filter
condition: "status IN ('pending', 'shipped')"
table:
  name: orders
  cols: [id, status]
  rows: [[1, delivered], [2, pending], [3, shipped], [4, cancelled], [5, pending]]
results: [false, true, true, false, true]
```

## How

```sql
WHERE status IN ('pending', 'shipped')
WHERE price BETWEEN 1000 AND 2000
WHERE status NOT IN ('cancelled', 'returned')
```

## Gotcha

`ordered_at` is a **timestamp** (date + time). The date `'2024-03-31'` means **31 March at 00:00:00**. So:

```sql
WHERE ordered_at BETWEEN '2024-03-01' AND '2024-03-31'
```

includes an order at 31 March 00:00:00 but **drops one at 31 March 09:15**. That's almost a whole day of sales missing from the March report.

Always use a **half-open range** for time:

```sql
WHERE ordered_at >= '2024-03-01' AND ordered_at < '2024-04-01'
```
