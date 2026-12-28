---
level: 3
title: "LAG and LEAD: looking at the previous row"
dataset: saas
example: |
  -- Each subscription with the plan the account had before it.
  SELECT account_id, plan, started_on,
         lag(plan) OVER (PARTITION BY account_id ORDER BY started_on) AS previous_plan
  FROM subscriptions
  ORDER BY account_id, started_on
  LIMIT 15;
predict:
  question: "The first row has no previous row. What does lag() return for it?"
  sql: |
    SELECT lag(x) OVER (ORDER BY x)
    FROM (VALUES (1), (2), (3)) AS v(x)
    ORDER BY x
    LIMIT 1;
  kind: value
exercises:
  - prompt: |
      Sales wants every **plan change**: subscriptions that replaced an earlier subscription of the same account. Columns: account_id, previous plan, new plan, started_on.
    solution: |
      WITH s AS (
        SELECT account_id, plan, started_on,
               lag(plan) OVER (PARTITION BY account_id ORDER BY started_on) AS prev
        FROM subscriptions
      )
      SELECT account_id, prev, plan, started_on FROM s WHERE prev IS NOT NULL;
    hints:
      - "For each subscription, fetch the plan from the account's previous subscription."
      - "lag(plan) OVER (PARTITION BY account_id ORDER BY started_on); the first one per account gets NULL."
      - "WITH s AS (SELECT account_id, plan, started_on, lag(plan) OVER (PARTITION BY account_id ORDER BY started_on) AS prev FROM subscriptions) SELECT account_id, prev, plan, started_on FROM s WHERE prev IS NOT NULL;"
    explain: |
      `lag(plan)` reads one row back within the same account. NULL means "this is the account's first subscription", so filtering it out leaves only changes.
  - prompt: |
      The board wants **new accounts per month** and the **change versus the previous month**. Columns: month (first day, as a date), new accounts, change. Oldest month first; the first month's change is NULL.
    solution: |
      WITH m AS (
        SELECT date_trunc('month', created_at)::date AS month, count(*) AS new_accounts
        FROM accounts
        GROUP BY 1
      )
      SELECT month, new_accounts, new_accounts - lag(new_accounts) OVER (ORDER BY month)
      FROM m
      ORDER BY month;
    ordered: true
    hints:
      - "First count accounts per month (date_trunc('month', …))."
      - "Then this month minus lag(this month's count) ordered by month."
      - "… SELECT month, new_accounts, new_accounts - lag(new_accounts) OVER (ORDER BY month) FROM m ORDER BY month;"
    explain: |
      Month-over-month change is `value - lag(value)`. With no PARTITION BY, the whole result is one sequence.
  - prompt: |
      Customer success wants users who went quiet: users whose **longest gap between two consecutive login days** is **more than 20 days**. Columns: user_id, longest gap (days).
    solution: |
      WITH days AS (
        SELECT DISTINCT user_id, occurred_at::date AS d
        FROM events WHERE event_name = 'login'
      ),
      gaps AS (
        SELECT user_id, d - lag(d) OVER (PARTITION BY user_id ORDER BY d) AS gap
        FROM days
      )
      SELECT user_id, max(gap)
      FROM gaps
      GROUP BY user_id
      HAVING max(gap) > 20;
    hints:
      - "Reduce logins to distinct (user, day) first, so two logins on one day don't make a 0-day gap."
      - "gap = d - lag(d) within each user (date minus date = days). Then the max gap per user."
      - "… gaps AS (SELECT user_id, d - lag(d) OVER (PARTITION BY user_id ORDER BY d) AS gap FROM days) SELECT user_id, max(gap) FROM gaps GROUP BY user_id HAVING max(gap) > 20;"
    explain: |
      Three steps: dedupe to days → gap to the previous day with lag → aggregate the gaps. You can't put `max(lag(…))` directly; windows inside aggregates aren't allowed, hence the CTE.
keyidea:
  - "`lag(x)` = x from the **previous** row in the window's order; `lead(x)` = from the **next** row."
  - "The first row's lag (and last row's lead) is NULL. `lag(x, 1, 0)` supplies a default."
  - "Change = `x - lag(x) OVER (ORDER BY t)`; time between events = `t - lag(t) OVER (…)`."
  - "PARTITION BY keeps the lookback inside each entity (account, user), so you never compare across them."
reasoning:
  - kind: bug
    prompt: |
      Monthly signups: `signups - lag(signups) OVER (ORDER BY month)` shows "growth" from **January to March** on one row. What's going on?
    choices:
      - text: "February had **no signups**, so it has no row. lag takes the previous **row**, not the previous **month**. Fill the calendar first (generate_series), then lag."
        correct: true
        why: |
          Window functions only see rows that exist. A missing month silently stretches the comparison. Join to a complete list of months with zeros.
      - text: lag needs a PARTITION BY.
        why: There's one series here; partitioning isn't the issue.
      - text: lag skips months with low values.
        why: lag never looks at values; it just steps back one row.
    takeaway: |
      "Previous row" isn't "previous period". **Fill gaps** before using lag/lead on time series.
video:
  why:
    - show: "Compared to when?"
      say: "Your manager looks at a number and asks, is that good? And you can't answer, because one number on its own means nothing. Two hundred signups. Last month was a hundred? Brilliant. Last month was four hundred? We have a problem."
    - show: "A row can't see its neighbour"
      say: "But a row in a table lives alone. It has no idea what the row before it looks like. So we have to give it a way to glance sideways."
  how:
    - show: "Lag looks back, lead looks ahead"
      say: "That's what these two do. Lag looks at the row behind. Lead looks at the row in front. You decide what the order is, usually time."
      code: |
        signups - lag(signups) OVER (ORDER BY month)
    - show: "The first one has nobody"
      say: "And the very first row looks back and sees nothing, so it gets null. That's right, and that's honest. Don't turn it into a zero, or it'll look like you grew from nothing."
    - show: "Previous row isn't previous month"
      say: "Now, here's what goes wrong in real life. If nobody signed up in March, there's no March row. So April looks back and sees February, and you report two months of change as one. Fill in the missing months first."
  recap:
    - show: "Change is the story"
      say: "So once you have a trend, use lag. The number tells people where they are. The change tells them where they're going."
---
## Why

*"Is growth speeding up?"* needs this month **compared to last month**. *"Which customers upgraded?"* needs this subscription **compared to the previous one**. Row-by-row comparisons are awkward in SQL because rows are a set with no "previous". Self-joins on "the previous month" are fiddly and break when a month is missing.

## What

`lag(col)` returns the value of `col` from the **previous row** in the window's order. `lead(col)` returns it from the **next row**.

| account | started_on | plan | lag(plan) | lead(plan) |
|---|---|---|---|---|
| 7 | 2023-03-01 | starter | NULL | pro |
| 7 | 2023-09-14 | pro | starter | NULL |
| 9 | 2023-04-02 | starter | NULL | NULL |

`PARTITION BY account_id` stops account 9 from seeing account 7's rows.

```viz
type: window
partition: account
order: started_on
func: "lag:plan"
as: "lag(plan)"
table:
  name: subscriptions
  cols: [account, started_on, plan]
  rows: [[7, "2023-03-01", starter], [7, "2023-09-14", pro], [9, "2023-04-02", starter], [7, "2024-02-01", enterprise]]
```

## How

```sql
SELECT month, revenue,
       revenue - lag(revenue) OVER (ORDER BY month) AS change,
       lead(revenue) OVER (ORDER BY month)          AS next_month
FROM monthly;
```

## Gotcha

`lag` means "previous **row**", not "previous month". If March has no row (zero signups), April's lag is **February**, and the change looks like a one-month change when it's two. Fill missing periods first (generate_series, coming up in date bucketing) when gaps are possible.
