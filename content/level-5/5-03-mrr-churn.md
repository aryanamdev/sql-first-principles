---
level: 5
title: "Case study: MRR and churn"
dataset: saas
example: |
  -- MRR on one date = the sum of mrr over subscriptions live on that date.
  SELECT sum(mrr) AS mrr_on_1_jul_2024
  FROM subscriptions
  WHERE started_on <= '2024-07-01'
    AND (ended_on IS NULL OR ended_on > '2024-07-01');
predict:
  question: "An account upgrading from starter to pro ends one subscription and starts another the same day. Does a naive 'subscriptions that ended' count include upgrades? How many ended subscriptions were followed by a new one for the same account on the same day?"
  sql: |
    SELECT count(*)
    FROM subscriptions s
    WHERE s.ended_on IS NOT NULL
      AND EXISTS (SELECT 1 FROM subscriptions n WHERE n.account_id = s.account_id AND n.started_on = s.ended_on);
  kind: value
exercises:
  - prompt: |
      Finance wants **MRR on the 1st of every month of 2024**. Columns: month (date), mrr. Oldest first.
    solution: |
      SELECT m::date, coalesce(sum(s.mrr), 0)
      FROM generate_series(date '2024-01-01', date '2024-12-01', interval '1 month') AS m
      LEFT JOIN subscriptions s
        ON s.started_on <= m AND (s.ended_on IS NULL OR s.ended_on > m)
      GROUP BY m
      ORDER BY m;
    ordered: true
    hints:
      - "Generate the 12 month-start dates, then attach every subscription live on each date."
      - "Live on date m: started_on <= m AND (ended_on IS NULL OR ended_on > m)."
      - "SELECT m::date, coalesce(sum(s.mrr), 0) FROM generate_series(date '2024-01-01', date '2024-12-01', interval '1 month') AS m LEFT JOIN subscriptions s ON … GROUP BY m ORDER BY m;"
    explain: |
      A **range join**: each subscription matches every month-start inside its lifetime. `ended_on > m` (not `>=`) because a subscription ending on 1 March isn't live on 1 March.
  - prompt: |
      **Churn** per month of 2024: accounts whose subscription ended that month **without** a replacement subscription starting the same day (an upgrade isn't churn). Columns: month (date), churned accounts, churned MRR. Only months with churn. Oldest first.
    solution: |
      SELECT date_trunc('month', s.ended_on)::date AS month, count(*), sum(s.mrr)
      FROM subscriptions s
      WHERE s.ended_on >= '2024-01-01' AND s.ended_on < '2025-01-01'
        AND NOT EXISTS (SELECT 1 FROM subscriptions n
                        WHERE n.account_id = s.account_id AND n.started_on = s.ended_on)
      GROUP BY 1
      ORDER BY 1;
    ordered: true
    hints:
      - "Ended subscriptions in 2024, minus the ones replaced by an upgrade."
      - "NOT EXISTS a subscription for the same account starting on the same day it ended."
      - "… WHERE s.ended_on >= '2024-01-01' AND s.ended_on < '2025-01-01' AND NOT EXISTS (SELECT 1 FROM subscriptions n WHERE n.account_id = s.account_id AND n.started_on = s.ended_on) GROUP BY 1 ORDER BY 1;"
    explain: |
      Without the NOT EXISTS, every upgrade would be reported as churn, the most expensive misunderstanding a SaaS dashboard can have.
  - prompt: |
      **Logo churn rate** per month of 2024: churned accounts that month ÷ accounts with a live subscription on the **1st** of that month, as a % with 2 decimals. Include every month (0 when nobody churned). Columns: month, active at start, churned, churn %.
    solution: |
      WITH months AS (
        SELECT m::date AS m FROM generate_series(date '2024-01-01', date '2024-12-01', interval '1 month') AS m
      ),
      active AS (
        SELECT mo.m, count(DISTINCT s.account_id) AS n
        FROM months mo JOIN subscriptions s
          ON s.started_on <= mo.m AND (s.ended_on IS NULL OR s.ended_on > mo.m)
        GROUP BY mo.m
      ),
      churned AS (
        SELECT date_trunc('month', s.ended_on)::date AS m, count(*) AS n
        FROM subscriptions s
        WHERE s.ended_on IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM subscriptions x WHERE x.account_id = s.account_id AND x.started_on = s.ended_on)
        GROUP BY 1
      )
      SELECT a.m, a.n, coalesce(c.n, 0), round(100.0 * coalesce(c.n, 0) / a.n, 2)
      FROM active a LEFT JOIN churned c ON c.m = a.m
      ORDER BY a.m;
    ordered: true
    hints:
      - "Two per-month numbers built separately (denominator and numerator), then joined: aggregate before joining."
      - "Denominator: distinct accounts with a live subscription on the 1st. Numerator: the churn query from the last exercise."
      - "… SELECT a.m, a.n, coalesce(c.n, 0), round(100.0 * coalesce(c.n, 0) / a.n, 2) FROM active a LEFT JOIN churned c ON c.m = a.m ORDER BY a.m;"
    explain: |
      Every rate needs a clear denominator: here, accounts that **could** churn that month. LEFT JOIN + coalesce keeps zero-churn months visible.
keyidea:
  - "**MRR on a date** = sum of mrr over subscriptions live that date: `started_on <= d AND (ended_on IS NULL OR ended_on > d)`."
  - "Monthly series: `generate_series` of dates, **range-joined** to subscriptions."
  - "An **upgrade** (end + same-day start) is not churn. Always exclude replacements."
  - "Churn rate = churned ÷ active at period start. Build numerator and denominator separately, then join."
reasoning:
  - kind: concept
    prompt: |
      An account ends its **starter** subscription and starts **pro** the same day. A churn report counts it as churned. Right or wrong?
    choices:
      - text: "Wrong. The **account** didn't leave; it upgraded. Churn is measured per account: churned only if no active subscription follows."
        correct: true
        why: |
          Counting ended subscriptions inflates churn and hides expansion revenue. Ask "did the customer leave?", not "did a row end?".
      - text: Right; any ended subscription is churn.
        why: That's measuring rows, not customers.
      - text: It depends on the MRR difference.
        why: The MRR difference is expansion; the account still didn't churn.
    takeaway: |
      Define metrics by the **business entity** (the customer), not by whatever rows change.
video:
  why:
    - show: "The first question in every board meeting"
      say: "If you ever sit in a board meeting for a subscription company, these are the first two questions. How much money comes in every month? And how much of it did we lose?"
    - show: "Like rent"
      say: "Monthly recurring revenue is a bit like rent. If you've got ten flats, you know roughly what's coming in next month. It's not every rupee you got. It's what you can count on, if nothing changes."
  how:
    - show: "Take a photo on one day"
      say: "So pick one day, like the first of the month. Which subscriptions are live on that day? Add up their monthly price. That's your number. Do it for each month, and you have a line."
      code: |
        WHERE started_on <= d
          AND (ended_on IS NULL OR ended_on > d)
    - show: "An upgrade isn't a goodbye"
      say: "Here's the mistake I see most. A customer moves to a bigger plan. Their old subscription ends, and a new one begins. If you only look at endings, you'll report a happy customer as lost."
    - show: "Is the last day in or out?"
      say: "And decide what the end date means. Is it the last day they had it, or the first day they didn't? Either's fine. But choose one, write it down, and use it everywhere."
  recap:
    - show: "Definitions first"
      say: "These numbers are easy to calculate and very hard to agree on. So agree first, in one written sentence. Then open the editor."
---
## Why

Every SaaS board meeting opens with two numbers: **MRR** (monthly recurring revenue) and **churn** (how much of it walks out each month). They look simple, but they're computed from subscriptions with start and end dates, plan changes and cancellations, and most early-stage dashboards get them wrong by counting upgrades as churn.

## What

A subscription is an interval of time:

```
account 7: starter ├──────────┤ pro ├──────────────▶ (still live)
                   Mar 2023   Sep 2023
account 9: starter ├────────────────┤               (churned Jun 2024)
```

- **MRR on date d**: add up every interval that covers d.
- **Churn in month M**: intervals that end in M **with no new interval starting** the same day for that account.
- **Expansion**: an interval replaced by a pricier one (starter → pro).


```viz
type: steps
steps:
  - caption: "Subscriptions are time intervals. Account 9 upgrades; account 12 churns."
    say: "Think of each subscription as a line with a start and an end. Account nine moves up a plan. Account twelve really does leave."
    tables: [{name: subscriptions, cols: [account, plan, mrr, started_on, ended_on], rows: [[9, starter, 49, "2024-01-10", "2024-04-02"], [9, pro, 149, "2024-04-02", null], [12, starter, 49, "2024-02-01", "2024-05-20"]]}]
  - caption: "MRR on a date = the sum of every interval covering it. Account 9 ending on 2 April is an upgrade, not churn: a new interval starts the same day."
    say: "Now pick a date, and add up every line that crosses it. Account nine ends one line and starts another on the same day. So that's an upgrade, not a goodbye."
    tables: [{name: mrr, cols: [month_start, mrr], rows: [["2024-02-01", 98], ["2024-03-01", 98], ["2024-05-01", 198], ["2024-06-01", 149]], highlight: [2, 3]}]
```

## How

```sql
SELECT m::date, sum(s.mrr)
FROM generate_series(date '2024-01-01', date '2024-12-01', interval '1 month') m
JOIN subscriptions s ON s.started_on <= m AND (s.ended_on IS NULL OR s.ended_on > m)
GROUP BY m ORDER BY m;
```

## Gotcha

Off-by-one dates. Is a subscription that ends on 1 March live on 1 March? Pick a convention (here: `ended_on` is the first day **without** service, so `ended_on > d`), write it down, and use it everywhere. Mixing `>` and `>=` between two reports is how finance and product end up presenting different MRR to the same board.
