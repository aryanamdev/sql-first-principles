---
level: 3
title: "CTEs: naming the steps of a query"
dataset: saas
example: |
  -- Welcome to Tasklane, a B2B SaaS. Step 1: paid revenue per account. Step 2: attach the company name.
  WITH paid AS (
    SELECT account_id, sum(amount) AS total
    FROM invoices
    WHERE status = 'paid'
    GROUP BY account_id
  )
  SELECT a.company, p.total
  FROM paid p
  JOIN accounts a ON a.id = p.account_id
  ORDER BY p.total DESC
  LIMIT 10;
predict:
  question: "A CTE is just a named query. What does this return?"
  sql: |
    WITH x AS (SELECT count(*) AS n FROM users)
    SELECT n FROM x;
  kind: value
exercises:
  - prompt: |
      The CFO wants accounts whose **total paid invoices** are **above the average account's** total paid. Columns: company, total. (Average over accounts that paid at least once.)
    solution: |
      WITH paid AS (
        SELECT account_id, sum(amount) AS total
        FROM invoices WHERE status = 'paid'
        GROUP BY account_id
      )
      SELECT a.company, p.total
      FROM paid p JOIN accounts a ON a.id = p.account_id
      WHERE p.total > (SELECT avg(total) FROM paid);
    hints:
      - "Step 1: total paid per account. Step 2: compare each to the average of step 1."
      - "Name step 1 with WITH paid AS (…); you can then read `paid` twice: in FROM and in a subquery."
      - "WITH paid AS (SELECT account_id, sum(amount) AS total FROM invoices WHERE status = 'paid' GROUP BY account_id) SELECT a.company, p.total FROM paid p JOIN accounts a ON a.id = p.account_id WHERE p.total > (SELECT avg(total) FROM paid);"
    explain: |
      The CTE is written once and used twice. With derived tables you'd have to paste the same GROUP BY query in two places.
  - prompt: |
      Sales wants a snapshot of **currently active** subscriptions (`ended_on` is NULL): per plan, the number of subscriptions and total MRR. Columns: plan, subscriptions, mrr.
    solution: |
      WITH active AS (
        SELECT * FROM subscriptions WHERE ended_on IS NULL
      )
      SELECT plan, count(*), sum(mrr)
      FROM active
      GROUP BY plan;
    hints:
      - "Step 1: only active subscriptions. Step 2: group them by plan."
      - "WITH active AS (SELECT * FROM subscriptions WHERE ended_on IS NULL) SELECT … FROM active GROUP BY plan"
      - "WITH active AS (SELECT * FROM subscriptions WHERE ended_on IS NULL) SELECT plan, count(*), sum(mrr) FROM active GROUP BY plan;"
    explain: |
      A one-step CTE is overkill for the computer, but it names the idea ("active subscriptions"), which helps the next human reading it.
  - prompt: |
      Finance wants **paid revenue per user** for each account: company, and total paid ÷ number of users, rounded to 2 decimals. Only accounts that have paid something.
    solution: |
      WITH paid AS (
        SELECT account_id, sum(amount) AS total
        FROM invoices WHERE status = 'paid'
        GROUP BY account_id
      ),
      seats AS (
        SELECT account_id, count(*) AS users
        FROM users
        GROUP BY account_id
      )
      SELECT a.company, round(p.total / s.users, 2)
      FROM paid p
      JOIN seats s ON s.account_id = p.account_id
      JOIN accounts a ON a.id = p.account_id;
    hints:
      - "Joining invoices to users directly would fan out (invoices × users). Aggregate each first."
      - "Two CTEs separated by a comma: WITH paid AS (…), seats AS (…)"
      - "… SELECT a.company, round(p.total / s.users, 2) FROM paid p JOIN seats s ON s.account_id = p.account_id JOIN accounts a ON a.id = p.account_id;"
    explain: |
      This is the "aggregate before you join" fix from Level 2, written as two named steps. Read it top to bottom like a recipe.
keyidea:
  - "`WITH name AS (query)` gives a query a name you can use like a table in the rest of the statement."
  - "Chain steps with commas: `WITH a AS (…), b AS (… FROM a …) SELECT … FROM b`. Each step can read the earlier ones."
  - "A CTE can be referenced **several times**; a derived table must be pasted again."
  - "Same power as derived tables, far easier to read: top to bottom instead of inside out."
reasoning:
  - kind: concept
    prompt: |
      A teammate rewrites a nested subquery as a CTE (`WITH paid AS (…)`) and says "now it's faster". Is that right in modern Postgres?
    choices:
      - text: "Usually no. Since Postgres 12, a simple CTE is **inlined** like a subquery, so the plan is the same. The win is readability, and reusing a step instead of pasting it twice."
        correct: true
        why: |
          The optimiser treats `WITH x AS (…)` much like `FROM (…) x`. Write CTEs to make the logic readable, step by step; measure with EXPLAIN when speed matters.
      - text: "Yes, CTEs are always computed once and cached, so they're always faster."
        why: "That was true before Postgres 12 (CTEs were an \"optimisation fence\") and often made things **slower**. Today they're usually inlined."
      - text: "No, CTEs are always slower because they create temporary tables."
        why: "No temporary table is created for a normal CTE; it's part of the same query plan."
    takeaway: |
      Use CTEs for **clarity**: name each step of the logic. Don't assume they change speed; check the plan.
video:
  why:
    - show: "Reading it inside out"
      say: "You open a query a colleague wrote last year. There are brackets inside brackets inside brackets. To understand it, you have to find the middle and crawl outwards. By the time you reach the end, you've forgotten the start."
    - show: "Nobody explains things that way"
      say: "And nobody talks like that. If you explained it to me, you'd say: first, I add up what each account paid. Then, I find the average. Then, I compare them. First, then, then."
  how:
    - show: "Give every step a name"
      say: "So SQL lets you write it that way too. You write with, give your first step a name, and put the query in brackets. Then the next step can use that name as if it were a real table."
      code: |
        WITH paid AS (
          SELECT account_id, sum(amount) AS total
          FROM invoices GROUP BY account_id
        )
        SELECT avg(total) FROM paid;
    - show: "Check one step at a time"
      say: "And here's why I love them. When the final number looks wrong, you don't stare at the whole thing. You select from the first step, look at it, then the second. You find the broken step in a minute."
    - show: "Gone when the query ends"
      say: "Just know that these names vanish the moment the query finishes. It's a sticky note, not a filing cabinet. If you want to keep it, that's called a view, and we'll get there."
  recap:
    - show: "Name them like you mean them"
      say: "So give your steps honest names. Paid per account beats temp two, every single time. Your query should read like the way you'd explain it over coffee."
---
## Why

New dataset: **Tasklane**, a project-management SaaS (open Schema). The CFO's questions are multi-step: *"revenue per account, then compare each to the average of those."* With Level 2 tools that's a derived table inside a subquery inside a WHERE: correct, but you read it inside out and paste the same subquery twice. Real analytics queries have 5 to 10 steps. We need a way to **name steps** and read them **top to bottom**.

## What

A **CTE** (Common Table Expression) is a named query that lives at the top of a statement:

```
WITH paid AS (            ← step 1, named "paid"
  SELECT account_id, sum(amount) AS total FROM invoices … GROUP BY account_id
)
SELECT … FROM paid …      ← the final step reads "paid" like a table
```

> **Mental model:** a recipe. Each CTE is a numbered step producing an intermediate dish; the final SELECT plates it.


```viz
type: steps
steps:
  - caption: "Step 1, named paid: total paid invoices per account."
    say: "First step. We add up what each account paid, and we call it paid."
    tables: [{name: paid, cols: [account_id, total], rows: [[1, 1788], [2, 588], [3, 4470], [4, 98]]}]
  - caption: "The final SELECT reads paid like a table, twice: once for the rows, once for avg(total) = 1736."
    say: "Now the last part can read from paid, just like a table. And it does it twice. Once for the accounts, and once for the average."
    tables:
      - {name: paid, cols: [account_id, total], rows: [[1, 1788], [2, 588], [3, 4470], [4, 98]], highlight: [0, 2]}
      - {name: result, cols: [account_id, total], rows: [[1, 1788], [3, 4470]], highlight: [0, 1]}
```

## How

```sql
WITH step1 AS (
  SELECT …
),
step2 AS (
  SELECT … FROM step1 …
)
SELECT … FROM step2;
```

Debugging tip: change the final line to `SELECT * FROM step1` to inspect any intermediate step.

## Gotcha

A CTE only exists for **its own statement**. Running `WITH paid AS (…) SELECT …;` and then `SELECT * FROM paid;` as a separate query fails: *relation "paid" does not exist*. If you need it again, repeat the WITH (or create a view, Level 4).
