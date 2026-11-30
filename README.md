# SQL from First Principles

Interactive SQL course that runs entirely in the browser (real Postgres via PGlite). No backend.

**Live:** https://sql-first-principles.vercel.app (every push to `main` redeploys on Vercel).

```bash
nvm use        # Node 24 (.nvmrc)
npm install
npm run dev    # http://localhost:5173
npm test       # checks every lesson's structure + runs every solution through the grader
npm run build  # static site in dist/ → deploy to Vercel/Netlify as-is
```

## Adding a lesson

Drop a Markdown file in `content/level-N/`, no code changes. Filename order is course order.

```markdown
---
level: 2
title: Counting with COUNT
example: |
  SELECT count(*) FROM orders;
predict:
  question: What will this return?
  sql: SELECT count(*) FROM products;
  kind: value            # rowcount | value | error
exercises:
  - prompt: |
      Stakeholder request in plain English.
    solution: |
      SELECT ...;
    ordered: false       # true when the request implies ORDER BY
    check: SELECT ...    # for INSERT/UPDATE/DELETE/DDL: compares this query's output afterwards
    hints: [nudge, approach, near-solution]
    explain: |
      Line-by-line explanation shown with the solution.
keyidea: [3–5 bullets]
---
## Why
## What
## How
## Gotcha
```

For engineering exercises, grade **behaviour** with the hidden helpers in `check`:
`grader.fails('UPDATE … bad value')` (true if Postgres rejects it; always rolled back) and
`grader.plan('SELECT …') LIKE '%Index%'` (does the planner use an index?).
Lesson `dataset:` is one of `ecommerce` (default), `rides`, `saas`, `bank`, `logs`.

Explore a dataset from the terminal while writing: `node scripts/query.mjs rides "SELECT count(*) FROM trips"`.

Then run `npm test`: it fails if a solution doesn't pass its own grader, returns nothing, or a section is missing.

## Layout

- `src/engine/`: Postgres runs in a Web Worker (`worker.ts`, client `pg.ts`) so long queries can be stopped (auto-stop after 20 s); every lesson attempt runs in `BEGIN … ROLLBACK`; grader; error explainer
- `src/datasets/*.sql`: five deterministic, deliberately messy datasets (ShopKart, ZipRide, Tasklane, Ledgerly, API logs)
- `content/level-0 … level-5/`: 64 lessons
- `src/reference/`: Cheat sheet and Patterns pages (Notes and Gotchas are generated from the lessons); every pattern is run by the tests
