---
level: 3
title: "Running totals: sums that accumulate"
dataset: bank
example: |
  SELECT posted_at, kind, amount,
         sum(amount) OVER (ORDER BY posted_at, id) AS balance
  FROM transactions
  WHERE account_id = 1
  ORDER BY posted_at, id;
predict:
  question: "A window with ORDER BY sums from the first row up to the current one. What's the last row's value?"
  sql: |
    SELECT sum(x) OVER (ORDER BY x)
    FROM (VALUES (1), (2), (3)) AS v(x)
    ORDER BY x DESC
    LIMIT 1;
  kind: value
exercises:
  - prompt: |
      A customer disputes their statement. Show account **7**'s ledger with a **running balance**, in posting order (ties by transaction id). Columns: posted_at, amount, balance.
    solution: |
      SELECT posted_at, amount, sum(amount) OVER (ORDER BY posted_at, id)
      FROM transactions
      WHERE account_id = 7
      ORDER BY posted_at, id;
    ordered: true
    hints:
      - "Amounts are signed, so the balance is just the sum of everything so far."
      - "sum(amount) OVER (ORDER BY posted_at, id)"
      - "SELECT posted_at, amount, sum(amount) OVER (ORDER BY posted_at, id) FROM transactions WHERE account_id = 7 ORDER BY posted_at, id;"
    explain: |
      Adding ORDER BY inside OVER changes the window from "all rows" to "all rows **up to this one**". The id tie-breaker makes two transactions at the same second accumulate one at a time.
  - prompt: |
      Risk wants to know **which accounts ever went overdrawn, and when first**: account_id, the posted_at of the first transaction that left the balance below zero, and that balance.
    solution: |
      WITH running AS (
        SELECT account_id, id, posted_at,
               sum(amount) OVER (PARTITION BY account_id ORDER BY posted_at, id) AS balance
        FROM transactions
      ),
      negative AS (
        SELECT *, row_number() OVER (PARTITION BY account_id ORDER BY posted_at, id) AS n
        FROM running WHERE balance < 0
      )
      SELECT account_id, posted_at, balance FROM negative WHERE n = 1;
    hints:
      - "Step 1: running balance per account (PARTITION BY account_id)."
      - "Step 2: keep rows with balance < 0; step 3: the first such row per account (row_number)."
      - "… negative AS (SELECT *, row_number() OVER (PARTITION BY account_id ORDER BY posted_at, id) AS n FROM running WHERE balance < 0) SELECT account_id, posted_at, balance FROM negative WHERE n = 1;"
    explain: |
      Window functions stack across CTEs: one window computes the balance, the next numbers the overdrawn moments. The account's **final** balance is positive again, so a simple `sum(amount) < 0` per account would have missed it.
  - prompt: |
      The board wants the bank's **net money flow per month** and the **cumulative total**. Columns: month (first day, as a date), net, cumulative. Oldest first.
    solution: |
      SELECT date_trunc('month', posted_at)::date AS month,
             sum(amount) AS net,
             sum(sum(amount)) OVER (ORDER BY date_trunc('month', posted_at)::date) AS cumulative
      FROM transactions
      GROUP BY 1
      ORDER BY 1;
    ordered: true
    hints:
      - "GROUP BY month gives the monthly net. The running total runs over those grouped rows."
      - "sum(sum(amount)) OVER (ORDER BY month): the inner sum is per month, the outer is the running window."
      - "SELECT date_trunc('month', posted_at)::date AS month, sum(amount), sum(sum(amount)) OVER (ORDER BY date_trunc('month', posted_at)::date) FROM transactions GROUP BY 1 ORDER BY 1;"
    explain: |
      Same trick as "share of total": windows run after GROUP BY, so they can accumulate grouped values. Internal transfers cancel out (−x and +x), except the broken ones from the FULL JOIN lesson.
keyidea:
  - "`sum(x) OVER (ORDER BY t)` = running total: each row sums everything up to itself."
  - "Add `PARTITION BY` to restart the total per entity (per account, per user)."
  - "Always make the window's ORDER BY **unique** (add id). With ties, the default frame adds all tied rows at once."
  - "`sum(sum(x)) OVER (ORDER BY month)` = cumulative total of grouped values."
reasoning:
  - kind: bug
    prompt: |
      A running balance uses `sum(amount) OVER (PARTITION BY account_id ORDER BY posted_at)`. Two transactions posted in the **same second** both show the balance after **both**. Why?
    choices:
      - text: "With ORDER BY, the default window frame includes all rows that **tie** on the order value, so tied rows are added together."
        correct: true
        why: |
          The default frame is `RANGE … CURRENT ROW`, which treats peers (equal `posted_at`) as one step. Make the order unique (`ORDER BY posted_at, id`) or use `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`.
      - text: "`sum` can't handle negative amounts."
        why: "sum adds negatives just fine; debits are negative on purpose."
      - text: "PARTITION BY resets the total on every row."
        why: "It resets per **account**, not per row."
      - text: "Timestamps are rounded to the minute."
        why: "Precision isn't the issue; the two rows genuinely share a timestamp, and the frame treats them as one step."
    takeaway: |
      Running totals need a **unique** order: add the id as a tie-breaker.
video:
  why:
    - show: "Your bank passbook"
      say: "Open your bank statement. Every line has an amount, and next to it, a balance. Now, where does that balance come from? It's everything that came before, all added up, plus this line."
  how:
    - show: "A sum that remembers"
      say: "And you already have the tools. A sum, with over, and an order. As soon as you add the order, the sum stops being one big total. It becomes a running one. It grows, line by line."
      code: |
        sum(amount) OVER (
          PARTITION BY account_id
          ORDER BY posted_at, id)
    - show: "One passbook per person"
      say: "Partition by the account, so that everyone gets their own passbook, starting from zero. Forget that, and you're adding my salary to your balance. Which, honestly, I'd be fine with."
    - show: "Two at the same second"
      say: "Watch out for ties again. If two transactions happen at the very same moment, the database adds both at once, and both lines show the same balance. Add the id to the order, and they line up one after the other."
  recap:
    - show: "Don't store what you can work out"
      say: "So notice that nobody had to save the balance anywhere. You keep the list of what happened, and the balance is just a way of looking at it."
---
## Why

A bank account's **balance** at any moment is the sum of every transaction up to that moment. A customer disputing a charge wants the balance after **each** line of their statement. Ledgerly doesn't store balances (storing them invites drift), so we must compute them: a sum that **grows row by row**.

## What

Put `ORDER BY` inside `OVER`, and the window becomes **"from the first row up to the current row"**:

```viz
type: window
order: posted_at
func: "sum:amount"
frame: running
as: "balance"
table:
  name: transactions
  cols: [posted_at, amount]
  rows: [["2024-01-01", 100000], ["2024-01-03", -2500], ["2024-02-01", 38500], ["2024-02-09", -4200]]
```

Without ORDER BY the window is every row (the grand total on every line). With it, the window **grows**.

## How

```sql
SELECT account_id, posted_at, amount,
       sum(amount) OVER (PARTITION BY account_id ORDER BY posted_at, id) AS balance
FROM transactions;
```

## Gotcha

By default, rows that **tie** on the ORDER BY are added **together** (the default frame is `RANGE … CURRENT ROW`, which includes all peers). Two transactions at the same second would both show the balance after **both**. Make the order unique (`ORDER BY posted_at, id`) or say `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` explicitly. Frames are next lesson.
