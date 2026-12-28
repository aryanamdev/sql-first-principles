---
level: 5
title: "Capstone: the Tasklane board pack"
dataset: saas
capstone: true
example: |
  -- Explore first: what does a subscription history look like?
  SELECT account_id, plan, mrr, started_on, ended_on
  FROM subscriptions
  ORDER BY account_id, started_on
  LIMIT 15;
exercises:
  - prompt: |
      **CFO:** *"MRR and number of paying accounts by plan, as of **1 December 2024**."* Columns: plan, accounts, mrr.
    solution: |
      SELECT plan, count(DISTINCT account_id), sum(mrr)
      FROM subscriptions
      WHERE started_on <= '2024-12-01' AND (ended_on IS NULL OR ended_on > '2024-12-01')
      GROUP BY plan;
    explain: |
      - "Live on a date" condition from the MRR lesson; group by plan.
  - prompt: |
      **CEO:** *"Our 5 biggest customers by lifetime **paid** revenue, with their current plan, or `churned` if they have no live subscription today (31 December 2024). Biggest first; ties by account id."* Columns: company, paid revenue, current plan.
    solution: |
      WITH paid AS (
        SELECT account_id, sum(amount) AS revenue
        FROM invoices WHERE status = 'paid'
        GROUP BY account_id
      ),
      current_plan AS (
        SELECT account_id, plan FROM subscriptions WHERE ended_on IS NULL
      )
      SELECT a.company, p.revenue, coalesce(c.plan, 'churned')
      FROM paid p
      JOIN accounts a ON a.id = p.account_id
      LEFT JOIN current_plan c ON c.account_id = p.account_id
      ORDER BY p.revenue DESC, a.id
      LIMIT 5;
    ordered: true
    explain: |
      - Aggregate invoices first (no fan-out), LEFT JOIN the live plan, coalesce the missing ones to `churned`.
  - prompt: |
      **Head of Growth:** *"For accounts created in **2024**, by industry: number of accounts and the % that were **activated**, meaning one of their users created a project within **7 days** of the account being created (1 decimal)."* Columns: industry, accounts, activated %.
    solution: |
      WITH firsts AS (
        SELECT u.account_id, min(e.occurred_at) AS first_project
        FROM events e JOIN users u ON u.id = e.user_id
        WHERE e.event_name = 'create_project'
        GROUP BY u.account_id
      )
      SELECT a.industry, count(*),
             round(100.0 * count(*) FILTER (WHERE f.first_project < a.created_at + interval '7 days') / count(*), 1)
      FROM accounts a
      LEFT JOIN firsts f ON f.account_id = a.id
      WHERE a.created_at >= '2024-01-01'
      GROUP BY a.industry;
    explain: |
      - Funnel at the **account** level: first project per account (one pass over events), then a 7-day window from account creation.
      - LEFT JOIN so accounts that never created a project stay in the denominator.
  - prompt: |
      **Board:** *"MRR on the 1st of each month of 2024, and the change from the previous month."* Columns: month, mrr, change (NULL for January). Oldest first.
    solution: |
      WITH monthly AS (
        SELECT m::date AS month, coalesce(sum(s.mrr), 0) AS mrr
        FROM generate_series(date '2024-01-01', date '2024-12-01', interval '1 month') AS m
        LEFT JOIN subscriptions s ON s.started_on <= m AND (s.ended_on IS NULL OR s.ended_on > m)
        GROUP BY m
      )
      SELECT month, mrr, mrr - lag(mrr) OVER (ORDER BY month)
      FROM monthly
      ORDER BY month;
    ordered: true
    explain: |
      - Range join for the MRR series, then `lag()` for month-over-month change.
keyidea:
  - "Board metrics are definitions first: write down \"live\", \"paid\", \"activated\", \"churned\" before any SQL."
  - "Aggregate each source before joining; LEFT JOIN to keep the zeros in denominators."
  - "Series over time: generate_series + range join, then window functions for change."
reasoning:
  - kind: concept
    prompt: |
      The CEO asks for **one number**: "How healthy is the business?" What's the best response?
    choices:
      - text: Pick total revenue and send it.
        why: One number hides churn, expansion and concentration risk.
      - text: "Ask what decision it will drive, then send a small set: MRR and its change split into new, expansion and churn, with how each was defined."
        correct: true
        why: |
          Good analysis starts from the decision. Definitions travel with the numbers so nobody misreads them.
      - text: Send every table in a spreadsheet.
        why: That hands the analysis back to the CEO.
    takeaway: |
      Start from the **decision**, choose a few well-defined metrics, and state the definitions.
video:
  why:
    - show: "The night before the board meeting"
      say: "This is it, the last one. Tomorrow, the board meets. Four people each need one number from you. And someone will hire, or not hire, because of what you say. That's a real responsibility, and you've earned it."
  how:
    - show: "Write the definition first"
      say: "Start with a sentence, not a query. An active account is an account that did this, in this time. If you can't finish that sentence, you're not ready to write any SQL, and that's fine. Go and ask."
    - show: "Check it a second way"
      say: "Then get the number twice, by two different roads. If they agree, you can sleep. If they don't, you've just found something important, and you've found it before the board did."
    - show: "Say what you left out"
      say: "And be honest about the edges. This excludes trials. This is up to the end of last month. One line like that is worth more than a second chart."
  recap:
    - show: "Look how far you've come"
      say: "You started this course asking what a table was. Now you can tell a room full of people what's true, and show them how you know. Well done. Really. Now go and do it on something that matters to you."
---
## The scenario

Tomorrow is Tasklane's quarterly board meeting. Four people need one number each for the board pack, and they all need to be **right**: these numbers decide budgets and hiring. No hints: everything from Levels 0–5 is fair game.


```viz
type: pipeline
title: "how to approach each request"
cols: [stage, what you do]
intro: "The Tasklane board pack: no hints, so use the same four moves on every request."
steps:
  - ["Define", "Write what live, paid, activated and churned mean"]
  - ["Shape", "What is one output row? What is each intermediate step?"]
  - ["Build", "One CTE per step, checking row counts"]
  - ["Challenge", "Would an upgrade, a NULL or an incomplete month change it?"]
```

## How to approach each request

1. **Define** the metric in one sentence before writing SQL (what counts as live? paid? activated?).
2. **Shape**: what is one output row? What intermediate tables (one row per what?) get you there?
3. **Build** in CTEs, checking each step's row count.
4. **Challenge** the answer: would an upgrade, a NULL, a duplicate event or an incomplete month change it?

## Gotcha

The board pack traps are the ones you've met all course: upgrades counted as churn, fan-out from joining invoices to users, inner joins dropping never-activated accounts from denominators, and "live" defined with the wrong inequality. Each request is checked against an exact answer, so a definition slip shows up as a wrong number, just like it would in the meeting.
