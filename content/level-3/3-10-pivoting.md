---
level: 3
title: "Pivoting: turning rows into columns"
dataset: saas
example: |
  SELECT plan,
         count(*) FILTER (WHERE ended_on IS NULL)     AS active,
         count(*) FILTER (WHERE ended_on IS NOT NULL) AS ended
  FROM subscriptions
  GROUP BY plan;
predict:
  question: "FILTER restricts which rows an aggregate sees. What does this return?"
  sql: |
    SELECT count(*) FILTER (WHERE x > 1)
    FROM (VALUES (1), (2), (3)) AS v(x);
  kind: value
exercises:
  - prompt: |
      Finance wants an **invoice status matrix for 2024**: one row per month, one column per status. Columns: month (first day, as a date), paid, open, void (counts). Oldest first.
    solution: |
      SELECT date_trunc('month', issued_on)::date,
             count(*) FILTER (WHERE status = 'paid'),
             count(*) FILTER (WHERE status = 'open'),
             count(*) FILTER (WHERE status = 'void')
      FROM invoices
      WHERE issued_on >= '2024-01-01'
      GROUP BY 1
      ORDER BY 1;
    ordered: true
    hints:
      - "Rows = months (GROUP BY), columns = statuses (one aggregate per status)."
      - "count(*) FILTER (WHERE status = 'paid') counts only paid invoices in each month."
      - "SELECT date_trunc('month', issued_on)::date, count(*) FILTER (WHERE status = 'paid'), count(*) FILTER (WHERE status = 'open'), count(*) FILTER (WHERE status = 'void') FROM invoices WHERE issued_on >= '2024-01-01' GROUP BY 1 ORDER BY 1;"
    explain: |
      Each `FILTER` aggregate sees a different subset of the same month's rows. Watch December: many invoices are still open because they were just issued.
  - prompt: |
      Sales wants **active subscriptions per industry by plan**: one row per industry, columns starter, pro, enterprise (counts of currently active subscriptions). Columns: industry, starter, pro, enterprise.
    solution: |
      SELECT a.industry,
             count(*) FILTER (WHERE s.plan = 'starter'),
             count(*) FILTER (WHERE s.plan = 'pro'),
             count(*) FILTER (WHERE s.plan = 'enterprise')
      FROM subscriptions s
      JOIN accounts a ON a.id = s.account_id
      WHERE s.ended_on IS NULL
      GROUP BY a.industry;
    hints:
      - "Industry is on accounts; plan and ended_on are on subscriptions."
      - "Filter to active subscriptions in WHERE, then one FILTER aggregate per plan."
      - "… FROM subscriptions s JOIN accounts a ON a.id = s.account_id WHERE s.ended_on IS NULL GROUP BY a.industry;"
    explain: |
      WHERE applies to all columns (only active subscriptions); each FILTER narrows one column further (only one plan).
  - prompt: |
      Product wants an **event summary for users 1 to 5**: one row per user with columns logins, projects (create_project), invites (invite_teammate). Order by user_id.
    solution: |
      SELECT user_id,
             count(*) FILTER (WHERE event_name = 'login'),
             count(*) FILTER (WHERE event_name = 'create_project'),
             count(*) FILTER (WHERE event_name = 'invite_teammate')
      FROM events
      WHERE user_id BETWEEN 1 AND 5
      GROUP BY user_id
      ORDER BY user_id;
    ordered: true
    hints:
      - "One row per user, one column per event type."
      - "count(*) FILTER (WHERE event_name = '…') for each of the three."
      - "SELECT user_id, count(*) FILTER (WHERE event_name = 'login'), count(*) FILTER (WHERE event_name = 'create_project'), count(*) FILTER (WHERE event_name = 'invite_teammate') FROM events WHERE user_id BETWEEN 1 AND 5 GROUP BY user_id ORDER BY user_id;"
    explain: |
      This "one row per entity, one column per behaviour" shape is the input to most product dashboards and ML features.
keyidea:
  - "**Pivot** = values of one column become separate columns. In SQL: GROUP BY the rows, one aggregate per column."
  - "`agg(…) FILTER (WHERE cond)` aggregates only matching rows. Postgres-native and clearer than `count(CASE WHEN … THEN 1 END)`."
  - "The column list is fixed in the query: a new status needs a new line of SQL."
  - "Pivot for humans (reports); keep data long (one row per fact) for storage and further querying."
reasoning:
  - kind: bug
    prompt: |
      A pivot shows revenue per plan as columns using `sum(mrr) FILTER (WHERE plan = 'enterprise')`. For some months the cell is **blank** instead of 0. Why, and does it matter?
    choices:
      - text: "sum over **no rows** is NULL, not 0. It matters: a spreadsheet adding the columns may skip or break on blanks. Wrap it: `coalesce(sum(…) FILTER (…), 0)`."
        correct: true
        sql: "SELECT sum(mrr) FILTER (WHERE plan = 'nope') AS raw, coalesce(sum(mrr) FILTER (WHERE plan = 'nope'), 0) AS fixed FROM subscriptions;"
        why: count() of nothing is 0, but sum/avg/min/max of nothing are NULL.
      - text: FILTER doesn't work with sum.
        why: It works with any aggregate.
      - text: The plan name is misspelled.
        why: That would make **every** cell blank, not some months.
    takeaway: |
      **count** of nothing is 0; **sum** of nothing is NULL. Coalesce pivot cells.
video:
  why:
    - show: "Thirty six rows and a sigh"
      say: "You send finance a perfectly correct result. Twelve months, three statuses, thirty six rows. And they sigh. They wanted a grid. Months going down, statuses going across. The way every spreadsheet they've ever used looks."
  how:
    - show: "One column, one condition"
      say: "There's no magic button for it, but the trick is simple. One row per month. Then each column is a sum with its own little rule. This one only adds up the paid ones. This one only adds the void ones."
      code: |
        sum(amount) FILTER (WHERE status = 'paid') AS paid,
        sum(amount) FILTER (WHERE status = 'void') AS void
    - show: "Three buckets, one walk"
      say: "Picture walking past a row of thirty six fruits with three buckets. You don't walk past three times. You walk once, and drop each fruit in the right bucket. That's what the database does here."
    - show: "Blank means zero, probably"
      say: "If a month had nothing in a status, a count says zero, but a sum says null. In a finance grid, a blank cell makes people nervous. So wrap it in coalesce, and let it say zero."
  recap:
    - show: "Long to work, wide to read"
      say: "Keep your data long while you work with it. Turn it wide only at the very end, for the person who has to read it."
---
## Why

Finance's spreadsheet has months **down** the side and statuses **across** the top. The database has one row per invoice, with status as a value. GROUP BY month, status gives the right numbers in a long list of rows, but nobody can read 36 rows when they wanted a 12 × 3 grid. We need to **turn status values into columns**.

## What

**Long** (how data is stored):

| month | status | n |
|---|---|---|
| Jan | paid | 70 |
| Jan | open | 3 |
| Feb | paid | 72 |

**Wide** (how humans read it):

| month | paid | open |
|---|---|---|
| Jan | 70 | 3 |
| Feb | 72 | 0 |

```viz
type: steps
steps:
  - caption: "Long format: one row per (month, status). Good for storing, hard to read."
    say: "This is the long version. One line for each month and status. Lovely to store, tiring to read."
    tables: [{name: long, cols: [month, status, n], rows: [[Jan, paid, 70], [Jan, open, 3], [Feb, paid, 72]]}]
  - caption: "GROUP BY month makes the rows; each count(*) FILTER (WHERE status = …) makes one column."
    say: "And now each month gets one line, and each status gets its own column. This is the one you send to finance."
    tables:
      - {name: long, cols: [month, status, n], rows: [[Jan, paid, 70], [Jan, open, 3], [Feb, paid, 72]], dim: [0, 1, 2]}
      - {name: wide, cols: [month, paid, open], rows: [[Jan, 70, 3], [Feb, 72, 0]], highlight: [0, 1]}
```

The trick: GROUP BY the row label (month), and write **one aggregate per column**, each counting only its own rows. Postgres has a neat clause for "only its own rows": `FILTER`.

## How

```sql
SELECT date_trunc('month', issued_on)::date AS month,
       count(*)    FILTER (WHERE status = 'paid') AS paid,
       sum(amount) FILTER (WHERE status = 'open') AS open_amount
FROM invoices
GROUP BY 1;
```

Level 2's `count(CASE WHEN status = 'paid' THEN 1 END)` does the same and works in every database; `FILTER` is shorter and harder to get wrong.

## Gotcha

`count(*) FILTER (…)` returns **0** when nothing matches, but `sum(x) FILTER (…)` returns **NULL**. In a pivot, NULL cells look like missing data. Wrap sums: `coalesce(sum(amount) FILTER (WHERE …), 0)`.
