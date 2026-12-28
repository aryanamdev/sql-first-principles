---
level: 4
title: "Views and materialized views: saving queries"
dataset: saas
example: |
  CREATE VIEW active_subscriptions AS
    SELECT * FROM subscriptions WHERE ended_on IS NULL;

  SELECT plan, count(*), sum(mrr)
  FROM active_subscriptions
  GROUP BY plan;
predict:
  question: "A view is a saved query. How many rows does reading this view return?"
  sql: |
    CREATE VIEW indian_accounts AS SELECT * FROM accounts WHERE country = 'India';
    SELECT * FROM indian_accounts;
  kind: rowcount
exercises:
  - prompt: |
      Finance keeps rewriting the same revenue query. Create a view named **`account_revenue`** with columns **account_id, company, paid_total**: the sum of **paid** invoices per account (accounts with no paid invoices left out).
    solution: |
      CREATE VIEW account_revenue AS
        SELECT a.id AS account_id, a.company, sum(i.amount) AS paid_total
        FROM accounts a
        JOIN invoices i ON i.account_id = a.id
        WHERE i.status = 'paid'
        GROUP BY a.id, a.company;
    check: |
      SELECT account_id, company, paid_total FROM account_revenue
    hints:
      - "CREATE VIEW name AS <any SELECT>."
      - "The SELECT inside is a normal join + GROUP BY. Alias the columns exactly as asked."
      - "CREATE VIEW account_revenue AS SELECT a.id AS account_id, a.company, sum(i.amount) AS paid_total FROM accounts a JOIN invoices i ON i.account_id = a.id WHERE i.status = 'paid' GROUP BY a.id, a.company;"
    explain: |
      Now anyone can write `SELECT * FROM account_revenue WHERE paid_total > 5000` without knowing which statuses count. The definition lives in one place.
  - prompt: |
      The board dashboard needs **signups per month** and it's slow on real data. Create a **materialized view** named **`monthly_signups`** with columns **month** (first day, as a date) and **signups** (new accounts).
    solution: |
      CREATE MATERIALIZED VIEW monthly_signups AS
        SELECT date_trunc('month', created_at)::date AS month, count(*) AS signups
        FROM accounts
        GROUP BY 1;
    check: |
      SELECT month, signups FROM monthly_signups ORDER BY month
    ordered: true
    hints:
      - "CREATE MATERIALIZED VIEW name AS <SELECT> stores the result."
      - "date_trunc('month', created_at)::date AS month, count(*) AS signups, GROUP BY 1."
      - "CREATE MATERIALIZED VIEW monthly_signups AS SELECT date_trunc('month', created_at)::date AS month, count(*) AS signups FROM accounts GROUP BY 1;"
    explain: |
      Reading a materialized view is reading a stored table: instant, no matter how expensive the query behind it was.
  - prompt: |
      Show staleness in action. In one run:

      1. create a materialized view **`user_count`** with one column **n** = number of users,
      2. add a user: account 1, email `'new.hire@example.com'`, role `'member'`, created_at `'2024-12-31 10:00+00'`,
      3. make the view reflect the new user.
    solution: |
      CREATE MATERIALIZED VIEW user_count AS SELECT count(*) AS n FROM users;
      INSERT INTO users (account_id, email, role, created_at)
      VALUES (1, 'new.hire@example.com', 'member', '2024-12-31 10:00+00');
      REFRESH MATERIALIZED VIEW user_count;
    check: |
      SELECT n FROM user_count
    hints:
      - "After the INSERT, SELECT n FROM user_count still shows the old count. Why?"
      - "A materialized view is a snapshot; it only changes when you refresh it."
      - "… INSERT INTO users …; REFRESH MATERIALIZED VIEW user_count;"
    explain: |
      A plain view would have shown the new count automatically. A materialized view trades freshness for speed: you decide when to recompute (on a schedule, after a batch load).
keyidea:
  - "A **view** is a named, saved query. Reading it re-runs the query: always fresh, no storage, no speed-up."
  - "A **materialized view** stores the result: fast to read, but **stale** until `REFRESH MATERIALIZED VIEW`."
  - "Use views to give a business definition one home (\"active subscription\", \"paid revenue\")."
  - "Use materialized views for expensive dashboard queries that can be minutes or hours old."
reasoning:
  - kind: tool
    prompt: |
      A board dashboard runs a 40-second aggregation over two years of invoices. The data only changes in a nightly load. What fits?
    choices:
      - text: "A plain view"
        why: "A view stores only the query text, so every dashboard load still runs the 40-second query."
      - text: "A materialized view, refreshed after the nightly load"
        correct: true
        why: |
          Reading it is reading a stored table: instant. It's stale between refreshes, but the data only changes nightly anyway.
      - text: "Copy-paste the query into each dashboard tile."
        why: "Still 40 seconds each time, and now the business logic lives in many places that drift apart."
    takeaway: |
      **View** = a named query (always fresh, no speed-up). **Materialized view** = a stored result (fast, refresh when the data changes).
video:
  why:
    - show: "Four reports, four answers"
      say: "Paid revenue per account. Finance has a query for it. The CEO's dashboard has one too. So does the churn model. They were all copied from the same place, two years ago. And today, they give different numbers."
  how:
    - show: "Save the question"
      say: "So instead of copying the query, save it under a name. That's a view. It isn't a copy of the data. It's a saved question. Every time someone uses it, it's asked again, fresh."
      code: |
        CREATE VIEW paid_revenue AS
        SELECT account_id, sum(amount) AS revenue
        FROM invoices WHERE status = 'paid'
        GROUP BY account_id;
    - show: "Save the answer"
      say: "Sometimes the question is expensive, and fifty people ask it every morning. Then you can save the answer instead. That's a materialized view. Like a photo. Very quick to look at, but it shows the moment it was taken."
      code: |
        REFRESH MATERIALIZED VIEW daily_revenue;
    - show: "How old is this photo?"
      say: "So with a photo, you have to decide how often to take a new one. And tell people. A dashboard that says, updated at six this morning, never gets anybody in trouble."
    - show: "Views on views on views"
      say: "Be a little careful about stacking them up. A view on a view on a view looks tiny, and then takes a full minute, because it's secretly doing all of that work underneath."
  recap:
    - show: "One definition, one place"
      say: "If two reports need to agree, they should share a definition. Not a copy of it. The same one."
---
## Why

"Paid revenue per account" appears in finance's reports, the CEO's dashboard and the churn model, each a slightly different copy. When finance decides void invoices should be excluded, someone must find and fix every copy. Meanwhile the board dashboard recomputes an expensive aggregation every time anyone opens it.

## What

|  | View | Materialized view |
|---|---|---|
| Stores | the query text | the query's **result** |
| Reading it | runs the query now | reads stored rows |
| Freshness | always current | as of the last `REFRESH` |
| Speed | same as the query | like reading a table |

> **Mental model:** a view is a **bookmark** to a query; a materialized view is a **photo** of its result.


```viz
type: timeline
lanes: [Base table, View, Materialized view]
value: what a SELECT sees
steps:
  - {lane: 2, text: "CREATE MATERIALIZED VIEW: result stored", value: "681 users"}
  - {lane: 0, text: "INSERT a new user", value: "table now has 682"}
  - {lane: 1, text: "SELECT from the view re-runs the query", value: "682 (always fresh)"}
  - {lane: 2, text: "SELECT from the materialized view reads the stored copy", value: "681 (stale)", bad: true}
  - {lane: 2, text: "REFRESH MATERIALIZED VIEW", value: "682"}
```

## How

```sql
CREATE VIEW account_revenue AS
  SELECT account_id, sum(amount) AS paid_total
  FROM invoices WHERE status = 'paid'
  GROUP BY account_id;

CREATE MATERIALIZED VIEW monthly_signups AS
  SELECT date_trunc('month', created_at)::date AS month, count(*) AS signups
  FROM accounts GROUP BY 1;

REFRESH MATERIALIZED VIEW monthly_signups;   -- recompute when needed
```

## Gotcha

Views stack. A view built on a view built on a view looks like a simple `SELECT * FROM report`, but runs every layer's joins each time. When a "simple" query is slow, check whether it's actually a view (`\d+ name` in psql, or `pg_views`), and read the real plan with EXPLAIN.
