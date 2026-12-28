---
level: 1
title: Removing duplicates with DISTINCT
example: |
  SELECT DISTINCT method
  FROM payments;
predict:
  question: "Products belong to 5 named categories, and one product (Mystery Box) has a **NULL** category. How many rows?"
  sql: |
    SELECT DISTINCT category FROM products;
  kind: rowcount
exercises:
  - prompt: |
      Finance needs the list of **order statuses** that exist in the data: each status once.
    solution: |
      SELECT DISTINCT status FROM orders;
    hints:
      - "1,500 orders, but only a handful of different statuses."
      - "Put DISTINCT right after SELECT."
      - "SELECT DISTINCT status FROM orders;"
    explain: |
      `DISTINCT` collapses identical rows into one. 1,500 rows in, 5 rows out.
  - prompt: |
      Marketing wants every **coupon code that was actually used**, each once (no NULL row).
    solution: |
      SELECT DISTINCT coupon_code FROM orders WHERE coupon_code IS NOT NULL;
    hints:
      - "DISTINCT treats NULL as a value, so it shows up as one row."
      - "Filter NULLs out with WHERE first."
      - "SELECT DISTINCT coupon_code FROM orders WHERE coupon_code IS NOT NULL;"
    explain: |
      `WHERE` runs before `DISTINCT` (which happens during `SELECT`), so the NULLs are gone before de-duplication.
  - prompt: |
      Growth wants to know **which customers have ordered at least once**: one row per **customer_id**.
    solution: |
      SELECT DISTINCT customer_id FROM orders;
    hints:
      - "Every order has a customer_id; repeat customers appear many times."
      - "De-duplicate customer_id."
      - "SELECT DISTINCT customer_id FROM orders;"
    explain: |
      Each customer appears once, however many orders they placed. Compare the count with the 201 rows in `customers`: the difference is customers who never ordered.
keyidea:
  - "`SELECT DISTINCT` removes duplicate **rows** from the result."
  - "It compares **all selected columns together**: `DISTINCT a, b` gives unique *pairs*."
  - "For DISTINCT, NULLs count as equal: all NULLs collapse into one row."
  - "DISTINCT can't fix messy data: `'Mumbai'` and `'mumbai'` are different values."
reasoning:
  - kind: better
    prompt: |
      **How many different customers placed an order?** Which query answers that?
    choices:
      - text: "`SELECT count(customer_id) FROM orders`"
        sql: "SELECT count(customer_id) FROM orders;"
        why: "Counts order rows that have a customer: one per order, so repeat customers are counted many times."
      - text: "`SELECT DISTINCT count(customer_id) FROM orders`"
        sql: "SELECT DISTINCT count(customer_id) FROM orders;"
        why: |
          DISTINCT applies to the **result rows**, and there's only one result row (the count). It removes nothing; you still get the number of orders.
      - text: "`SELECT count(DISTINCT customer_id) FROM orders`"
        sql: "SELECT count(DISTINCT customer_id) FROM orders;"
        correct: true
        why: "The DISTINCT is inside the aggregate, so each customer id is counted once."
    takeaway: |
      Where DISTINCT sits changes the question: `SELECT DISTINCT …` de-duplicates output rows; `count(DISTINCT x)` counts different values of x.
video:
  why:
    - show: "UPI, UPI, card, UPI, cash"
      say: "Finance asks, which payment methods do our customers use? You run it, and you get more than a thousand rows. UPI, UPI, card, UPI. Technically correct. Completely useless."
  how:
    - show: "One of each, please"
      say: "They want the short list. One of each. So you add a single word, distinct, and the repeats melt away."
      code: |
        SELECT DISTINCT method FROM payments;
    - show: "It looks at the whole row"
      say: "But watch what happens if you add a second column. Distinct doesn't look at just the first one. It compares the whole row. So distinct city and name gives you every different pair, not every different city."
    - show: "Same to you, different to the computer"
      say: "And it can't read your mind. To you, Mumbai with a capital M and mumbai without one are the same place. To the database, those are two different pieces of text. You'll meet that mess properly in a couple of lessons."
  recap:
    - show: "Don't use it as a bandage"
      say: "One last warning. If a query gives you duplicates you didn't expect, don't just slap distinct on top. Find out why they're there. Distinct can hide a real mistake, and it'll hide it very well."
---
## Why

Finance asks: *"Which payment methods do customers use?"* There are 1,178 payments, but they only want the short list of **different** methods. Duplicates hide the answer.

## What

`DISTINCT` removes **duplicate rows from the result**. Two rows are duplicates when **every selected column** matches.

It happens at the `SELECT` step: FROM → WHERE → **SELECT DISTINCT** → ORDER BY → LIMIT.

```viz
type: steps
steps:
  - caption: "SELECT city FROM customers: one row per customer, so cities repeat."
    say: "One row for every customer, so naturally the cities repeat."
    tables: [{name: result, cols: [city], rows: [[Delhi], [Mumbai], [Delhi], [Pune], [Mumbai], [Delhi]]}]
  - caption: "DISTINCT lets only the first copy of each value through."
    say: "Distinct lets the first Mumbai in, and then stops every other Mumbai at the door."
    tables: [{name: result, cols: [city], rows: [[Delhi], [Mumbai], [Delhi], [Pune], [Mumbai], [Delhi]], drop: [2, 4, 5]}]
  - caption: "3 rows left. (Careful: 'Mumbai' and 'mumbai ' would still count as different values.)"
    say: "And we're down to three. But careful. If one of them had been typed differently, it would've slipped right past."
    tables: [{name: result, cols: [city], rows: [[Delhi], [Mumbai], [Pune]]}]
```

> **Mental model:** pour the result rows through a sieve that only lets the first copy of each unique row through.

## How

```sql
SELECT DISTINCT method FROM payments;
SELECT DISTINCT category FROM products ORDER BY category;
```

## Gotcha

1. **DISTINCT applies to the whole row**, not just the first column:

   ```sql
   SELECT DISTINCT city, name FROM customers;   -- unique (city, name) pairs, not unique cities
   ```

2. **DISTINCT can't see that values mean the same thing.** Run `SELECT DISTINCT city FROM customers;`: you'll get `Mumbai`, `mumbai` and `MUMBAI ` as three "different" cities. The next lessons fix that.

3. Reaching for `DISTINCT` to make duplicates "go away" often hides a real bug (usually a bad JOIN; see Level 2). First ask **why** there are duplicates.
