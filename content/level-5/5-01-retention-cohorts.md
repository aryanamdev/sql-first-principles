---
level: 5
title: "Case study: retention cohorts"
dataset: saas
example: |
  -- Step 1 of every cohort analysis: assign each user to the month they signed up.
  SELECT date_trunc('month', created_at)::date AS cohort, count(*) AS users
  FROM users
  GROUP BY 1
  ORDER BY 1;
predict:
  question: "Users only count as 'retained in month k' if they log in during that calendar month. Signup month 0 always shows 100%? (true/false: does every user log in during their signup month?)"
  sql: |
    SELECT count(*) = count(DISTINCT l.user_id)
    FROM users u
    LEFT JOIN events l ON l.user_id = u.id AND l.event_name = 'login'
      AND date_trunc('month', l.occurred_at) = date_trunc('month', u.created_at);
  kind: value
exercises:
  - prompt: |
      The board wants **cohort sizes**: users per signup month. Columns: cohort (first day of month, as a date), users. Oldest first.
    solution: |
      SELECT date_trunc('month', created_at)::date AS cohort, count(*)
      FROM users
      GROUP BY 1
      ORDER BY 1;
    ordered: true
    hints:
      - "A cohort is a group defined by when its members started."
      - "date_trunc('month', created_at) buckets users by signup month."
      - "SELECT date_trunc('month', created_at)::date AS cohort, count(*) FROM users GROUP BY 1 ORDER BY 1;"
    explain: |
      Comparing cohorts (users who joined in March vs in June) separates "the product got stickier" from "we just acquired more users".
  - prompt: |
      **Month-1 retention** per cohort: of the users who signed up in month M, how many **logged in during month M+1**? Columns: cohort, users, retained, retention % (1 decimal). Cohorts up to **November 2024** (December has no next month yet). Oldest first.
    solution: |
      WITH u AS (
        SELECT id, date_trunc('month', created_at) AS cohort FROM users
      ),
      active AS (
        SELECT DISTINCT user_id, date_trunc('month', occurred_at) AS month
        FROM events WHERE event_name = 'login'
      )
      SELECT u.cohort::date, count(*) AS users, count(a.user_id) AS retained,
             round(100.0 * count(a.user_id) / count(*), 1)
      FROM u
      LEFT JOIN active a ON a.user_id = u.id AND a.month = u.cohort + interval '1 month'
      WHERE u.cohort < '2024-12-01'
      GROUP BY u.cohort
      ORDER BY u.cohort;
    ordered: true
    hints:
      - "Two building blocks: each user's cohort month, and the set of (user, month) pairs where they were active."
      - "LEFT JOIN users to activity on the same user AND month = cohort + 1 month; count the matches."
      - "… LEFT JOIN active a ON a.user_id = u.id AND a.month = u.cohort + interval '1 month' … round(100.0 * count(a.user_id) / count(*), 1)"
    explain: |
      `active` is deduplicated to one row per user per month, so a user who logged in 20 times still counts once. The LEFT JOIN keeps users who didn't come back (they're the denominator).
  - prompt: |
      The full **retention matrix**: per cohort, the number of users active in months **1, 2 and 3** after signup, as columns. Columns: cohort, users, m1, m2, m3. Cohorts up to **September 2024**. Oldest first.
    solution: |
      WITH u AS (
        SELECT id, date_trunc('month', created_at) AS cohort FROM users
      ),
      active AS (
        SELECT DISTINCT user_id, date_trunc('month', occurred_at) AS month
        FROM events WHERE event_name = 'login'
      ),
      offsets AS (
        SELECT u.cohort, u.id,
               (extract(year FROM a.month) - extract(year FROM u.cohort)) * 12
               + extract(month FROM a.month) - extract(month FROM u.cohort) AS k
        FROM u LEFT JOIN active a ON a.user_id = u.id
      )
      SELECT cohort::date,
             count(DISTINCT id),
             count(DISTINCT id) FILTER (WHERE k = 1),
             count(DISTINCT id) FILTER (WHERE k = 2),
             count(DISTINCT id) FILTER (WHERE k = 3)
      FROM offsets
      WHERE cohort < '2024-10-01'
      GROUP BY cohort
      ORDER BY cohort;
    ordered: true
    hints:
      - "For each (user, active month) pair, compute k = months between cohort and activity month."
      - "k = (year difference) × 12 + (month difference). Then pivot with count(DISTINCT id) FILTER (WHERE k = 1), …"
      - "… offsets AS (SELECT u.cohort, u.id, (extract(year FROM a.month) - extract(year FROM u.cohort)) * 12 + extract(month FROM a.month) - extract(month FROM u.cohort) AS k FROM u LEFT JOIN active a ON a.user_id = u.id) SELECT cohort::date, count(DISTINCT id), count(DISTINCT id) FILTER (WHERE k = 1), …"
    explain: |
      This is the classic cohort triangle: rows = cohorts, columns = months since signup. The LEFT JOIN keeps users with no activity so they still count in the cohort size; `count(DISTINCT id)` undoes the fan-out from joining many active months.
keyidea:
  - "**Cohort** = users grouped by when they started. **Retention** = share of a cohort still active k periods later."
  - "Build blocks: (user → cohort), (user, period) activity deduplicated, then join on period = cohort + k."
  - "LEFT JOIN from users so the people who left stay in the denominator."
  - "Months between dates: `(y2 - y1) * 12 + (m2 - m1)`. Pivot the k columns with `FILTER`."
  - "Exclude incomplete periods (the latest cohort has no 'next month' yet)."
reasoning:
  - kind: bug
    prompt: |
      A retention chart shows the **newest cohort** with terrible month-3 retention. Product panics. What's the first thing to check?
    choices:
      - text: "Whether the newest cohort has even **had** three months yet. If not, its month-3 number is incomplete, not bad. Show only periods each cohort has fully lived through."
        correct: true
        why: |
          Incomplete periods look like drops. Mask cells whose period end is after today.
      - text: Whether the signup page is broken.
        why: Maybe later, but first rule out the arithmetic artefact.
      - text: Whether count(DISTINCT) is too slow.
        why: Speed doesn't change the number.
    takeaway: |
      Before reading a cohort cell, ask: **has this cohort lived that long?**
video:
  why:
    - show: "Engagement is up. Is it?"
      say: "The CEO says, engagement is up, look at the chart. And it is. More active users every month. But you've got a small uneasy feeling. What if more people are joining, and more people are leaving too?"
    - show: "A leaky bucket"
      say: "Think of a bucket with a hole in it. If you pour faster, the water still rises. But that doesn't mean you fixed the hole. To see the hole, you have to follow one jug of water, and see how much is left."
  how:
    - show: "Follow one class at a time"
      say: "So we group people by the month they joined. The January class. The February class. Then for each class we ask: one month later, how many are still here? Two months later?"
    - show: "Read down, then across"
      say: "Read across, and you see how one class fades. Read down, and you see if newer classes are doing better than older ones. That second one is the question your investors really care about."
    - show: "They haven't had time yet"
      say: "Be careful with the newest class. If they joined last week, their three month number is zero. Not because they left. Because three months haven't happened. Leave those cells empty, or you'll frighten everyone."
  recap:
    - show: "Size the class once"
      say: "And always divide by how many people were in the class to begin with. Fix that number on day one, and never let it move."
---
## Why

Tasklane's signups grew all year, and the CEO says "engagement is up". But is it? Total active users can rise simply because more people signed up, while each new group quietly churns faster. The question investors actually ask: **of the people who joined in March, how many are still here a month later, and is that number getting better for newer groups?** That's a cohort analysis.

## What

A **cohort table**: rows are signup months, columns are months since signup, cells are users still active.

| cohort | users | m1 | m2 | m3 |
|---|---|---|---|---|
| 2024-01 | 27 | 25 | 25 | 22 |
| 2024-02 | 34 | 29 | 29 | 26 |

Read **across** a row to see one cohort decay; read **down** a column to see whether newer cohorts retain better.

Three building blocks, each a CTE:

1. **Cohort per user**: `date_trunc('month', created_at)`.
2. **Activity**: distinct (user, month) pairs with a login.
3. **Offset**: months between cohort and activity, then pivot.


```viz
type: steps
steps:
  - caption: "Step 1: give every user a cohort, the month they signed up."
    say: "First, everyone gets a label. The month they joined. It never changes after that."
    tables: [{name: users, cols: [user, cohort], rows: [[u1, Jan], [u2, Jan], [u3, Jan], [u4, Feb], [u5, Feb]]}]
  - caption: "Step 2: the months each user was active (logged in at least once)."
    say: "Next, we note the months when each person actually showed up."
    tables: [{name: active months, cols: [user, month], rows: [[u1, Feb], [u1, Mar], [u2, Feb], [u4, Mar], [u4, Apr], [u5, Mar]]}]
  - caption: "Step 3: count active users k months after their cohort. Read across a row to watch a cohort decay."
    say: "And then we count. Read across a row, and you can watch that group slowly fade."
    tables: [{name: retention, cols: [cohort, users, m1, m2], rows: [[Jan, 3, 2, 1], [Feb, 2, 2, 1]], highlight: [0, 1]}]
```

## How

```sql
WITH u AS (SELECT id, date_trunc('month', created_at) AS cohort FROM users),
active AS (SELECT DISTINCT user_id, date_trunc('month', occurred_at) AS month
           FROM events WHERE event_name = 'login')
SELECT u.cohort, count(*) AS users, count(a.user_id) AS retained_m1
FROM u LEFT JOIN active a ON a.user_id = u.id AND a.month = u.cohort + interval '1 month'
GROUP BY u.cohort;
```

## Gotcha

**Incomplete periods** fake a collapse: the newest cohort shows 0% month-3 retention simply because month 3 hasn't happened yet. Always cut cohorts that haven't had time to reach the column you're reporting. (In this dataset each user's logins stop about 90 days after signup, so you'd see a cliff from month 4 on: a property of the simulation, worth spotting before presenting it as a product insight.)
