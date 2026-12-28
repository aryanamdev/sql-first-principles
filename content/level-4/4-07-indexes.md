---
level: 4
title: "Indexes and EXPLAIN: making queries fast"
dataset: logs
example: |
  -- How does Postgres find one user's requests? Read the plan, then add the index line below and run again.
  -- CREATE INDEX requests_user_id_idx ON requests (user_id);
  EXPLAIN ANALYZE
  SELECT * FROM requests WHERE user_id = 42;
predict:
  question: "Postgres creates one index automatically for every primary key. How many indexes does `requests` have right now?"
  sql: |
    SELECT count(*) FROM pg_indexes WHERE tablename = 'requests';
  kind: value
exercises:
  - prompt: |
      Support looks up a user's requests all day (`WHERE user_id = …`). Create the index that lets Postgres **stop scanning the whole table** for that query.
    solution: |
      CREATE INDEX requests_user_id_idx ON requests (user_id);
    check: |
      SELECT grader.plan('SELECT * FROM requests WHERE user_id = 42') LIKE '%Index%'
    hints:
      - "Look at the plan in the example: 'Seq Scan' means every row is read."
      - "CREATE INDEX some_name ON table (column)"
      - "CREATE INDEX requests_user_id_idx ON requests (user_id);"
    explain: |
      The grader asks the planner how it would run the query; it must now use an index (Index Scan or Bitmap Index Scan). Try `EXPLAIN ANALYZE` before and after: the execution time drops by an order of magnitude even on just 20,000 rows.
  - prompt: |
      The checkout dashboard runs this constantly:

      ```sql
      SELECT * FROM requests
      WHERE endpoint = '/api/checkout' AND ts >= '2024-03-08 14:00' AND ts < '2024-03-08 15:30';
      ```
      Create **one composite index** that serves both conditions (equality column first).
    solution: |
      CREATE INDEX requests_endpoint_ts_idx ON requests (endpoint, ts);
    check: |
      SELECT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'requests' AND indexdef LIKE '%(endpoint, ts)%'),
             grader.plan($$SELECT * FROM requests WHERE endpoint = '/api/checkout' AND ts >= '2024-03-08 14:00' AND ts < '2024-03-08 15:30'$$) LIKE '%Index%'
    hints:
      - "An index can cover several columns; order matters."
      - "Put the column compared with = first, the range column (ts) second."
      - "CREATE INDEX requests_endpoint_ts_idx ON requests (endpoint, ts);"
    explain: |
      A composite index is sorted by endpoint, then by ts within each endpoint, like a phone book sorted by surname then first name. Postgres jumps to `/api/checkout`, then to 14:00, and reads forward until 15:30. With `(ts, endpoint)` it would have to read every endpoint in the time window.
  - prompt: |
      SRE's error page queries `WHERE status >= 500`, about 1% of rows. Create a **partial index** that only contains those rows.
    solution: |
      CREATE INDEX requests_errors_idx ON requests (ts) WHERE status >= 500;
    check: |
      SELECT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename = 'requests' AND indexdef LIKE '%WHERE%status >= 500%'),
             grader.plan('SELECT * FROM requests WHERE status >= 500 ORDER BY ts') LIKE '%Index%'
    hints:
      - "CREATE INDEX … WHERE condition indexes only matching rows."
      - "Index the column you sort or filter by within those rows (ts), and add WHERE status >= 500."
      - "CREATE INDEX requests_errors_idx ON requests (ts) WHERE status >= 500;"
    explain: |
      A partial index is tiny (1% of the table) and costs nothing on the 99% of inserts it doesn't cover. Postgres uses it whenever a query's WHERE implies the index's condition.
keyidea:
  - "Without an index, Postgres reads every row (**Seq Scan**). An index is a sorted lookup structure (a B-tree) that jumps straight to matching rows."
  - "`EXPLAIN` shows the plan; `EXPLAIN ANALYZE` runs it and shows real times and row counts."
  - "Composite index `(a, b)`: use for `a = ? AND b …`; equality columns first, range column last. It also serves `a = ?` alone, not `b` alone."
  - "Every index slows INSERT/UPDATE and takes space. Index what you **query often and selectively**, not every column."
  - "Indexes don't help when most rows match, or when you wrap the column in a function (`lower(endpoint)`) unless the index is on that expression."
reasoning:
  - kind: fast
    prompt: |
      A dashboard filters `WHERE endpoint = '/api/checkout' AND ts >= :start AND ts < :end`. Which single index serves it best?
    choices:
      - text: "`(ts, endpoint)`"
        why: |
          Sorted by time first, so Postgres reads **every endpoint** in the time window and filters checkout out afterwards.
      - text: "`(endpoint, ts)`"
        correct: true
        why: |
          Equality column first, range column second: jump to `/api/checkout`, then to `:start`, read forward until `:end`. Only matching rows are touched.
      - text: "Two separate indexes, on `endpoint` and on `ts`."
        why: "Postgres can combine them (bitmap AND), but it reads more than a composite index that's already in the right order."
      - text: "An index on `status`."
        why: "The query doesn't filter on status, so the index is never used."
    takeaway: |
      For `a = ? AND b BETWEEN …`, index **(a, b)**: equality columns first, range or sort column last.
  - kind: fast
    prompt: |
      This query is slow even though `endpoint` has an index. Why, and what's the fix?
    sql: "SELECT count(*) FROM requests WHERE lower(endpoint) = '/api/search';"
    choices:
      - text: "The index is sorted by `endpoint`, not `lower(endpoint)`, so it can't be used. Index the expression, or clean the data so plain `=` works."
        correct: true
        why: |
          Postgres can use an index only when the query compares the **same expression** the index is built on. `CREATE INDEX … ON requests (lower(endpoint))` fixes it.
      - text: "count(*) always scans the whole table."
        why: "Counting matching rows can use an index when the WHERE can."
      - text: "Text columns can't be indexed."
        why: "They can, and very commonly are."
    takeaway: |
      Wrapping an indexed column in a function hides it from the index. Compare the **bare column**, or index the expression.
video:
  why:
    - show: "The book without an index"
      say: "I hand you a thousand page book, and ask you to find every mention of Kolkata. If there's no index at the back, you know what you have to do. Read every page. Now do it again tomorrow. That's your database, right now."
  how:
    - show: "A sorted list with page numbers"
      say: "An index in a database is the same thing as in a book. A separate, sorted list that says, here's the value, and here's where to find it. Because it's sorted, you can jump straight to the right place."
      code: |
        CREATE INDEX ON requests (endpoint);
    - show: "Ask it what it's planning"
      say: "And you don't have to guess whether it's being used. Put the word explain in front of your query, and Postgres tells you its plan. If you see seq scan on a big table, it's reading the entire book."
      code: |
        EXPLAIN ANALYZE
        SELECT * FROM requests WHERE endpoint = '/api/search';
    - show: "Don't change the word"
      say: "One thing breaks this again and again. If you wrap the column in a function, like lower, the index can't help. The list is sorted by the original words, not by your changed ones. So clean your data, or build an index on the changed version."
    - show: "So why not index everything?"
      say: "Because every index has to be kept up to date. Each time a row is added, every one of those lists needs a new entry. Fast to read, slower to write. You're paying for it, so choose."
  recap:
    - show: "Look, then fix, then look again"
      say: "So the routine is: explain it, add the index, explain it again. If the plan didn't change, take the index out."
---
## Why

SRE's dashboard queries the logs table hundreds of times a minute. Today it has 20,000 rows; in production, 2 billion. Each query reads **every row** to find a few dozen. Faster hardware won't fix an algorithm that grows with the table. We need a way to **find rows without looking at all of them**.

## What

An **index** is a separate, sorted structure (a B-tree) mapping column values to row locations, like the index at the back of a book.

| Without index (Seq Scan) | With index (Index Scan) |
|---|---|
| read all N rows, keep matches | walk the tree (about log N steps), read only matches |
| 20,000 rows → 20,000 checks | 20,000 rows → ~15 steps + the matches |

```viz
type: steps
steps:
  - caption: "Seq Scan: to find user 42, Postgres reads every row and checks it."
    say: "With no index, it starts at the top, and checks every single row. Is it forty two? No. Is it forty two? No."
    tables: [{name: requests, cols: [id, user_id], rows: [[1, 17], [2, 42], [3, 903], [4, 8], [5, 42], [6, 311], [7, 42], [8, 56]], highlight: [0, 1, 2, 3, 4, 5, 6, 7]}]
  - caption: "Index: a separate list sorted by user_id. Postgres jumps straight to the 42s and reads only those rows."
    say: "With an index, it goes straight to the forty twos, picks them up, and leaves. It never even looks at the rest."
    tables:
      - {name: "index on user_id", cols: [user_id, row], rows: [[8, 4], [17, 1], [42, 2], [42, 5], [42, 7], [56, 8], [311, 6], [903, 3]], highlight: [2, 3, 4], dim: [0, 1, 5, 6, 7]}
      - {name: requests, cols: [id, user_id], rows: [[2, 42], [5, 42], [7, 42]], highlight: [0, 1, 2]}
```

**EXPLAIN** shows the plan Postgres chose; **EXPLAIN ANALYZE** also runs it and reports actual time:

```
Seq Scan on requests  (actual time=0.01..2.10 rows=22)   Filter: (user_id = 42)  Rows Removed by Filter: 19583
Bitmap Index Scan on requests_user_id_idx  (actual time=0.02..0.02 rows=22)
```

Read plans bottom-up (innermost first). Look for: *Seq Scan* on big tables, *Rows Removed by Filter* in the thousands, and estimated vs actual row counts that disagree wildly.

## How

```sql
EXPLAIN ANALYZE SELECT * FROM requests WHERE user_id = 42;   -- before
CREATE INDEX requests_user_id_idx ON requests (user_id);
EXPLAIN ANALYZE SELECT * FROM requests WHERE user_id = 42;   -- after
```

(Only the last statement's output is shown, so run "before" and "after" as separate runs, or uncomment the index line in the example.)

## Gotcha

An index on `endpoint` does **not** help `WHERE lower(endpoint) = '/api/search'`: the index is sorted by `endpoint`, not by `lower(endpoint)`. Either index the expression (`CREATE INDEX … ON requests (lower(endpoint))`) or clean the data so you don't need the function. And for small tables or conditions matching most rows, a Seq Scan **is** the fastest plan; Postgres is right to ignore your index.
