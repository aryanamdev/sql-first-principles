---
level: 2
title: "Subqueries in FROM: aggregating an aggregate"
dataset: rides
example: |
  -- Step 1 (inner): trips per rider. Step 2 (outer): average of those counts.
  SELECT round(avg(n), 2) AS avg_trips_per_rider
  FROM (
    SELECT rider_id, count(*) AS n
    FROM trips
    GROUP BY rider_id
  ) AS per_rider;
predict:
  question: "What's the largest number of trip requests made by a single rider?"
  sql: |
    SELECT max(n)
    FROM (SELECT rider_id, count(*) AS n FROM trips GROUP BY rider_id) AS per_rider;
  kind: value
exercises:
  - prompt: |
      HR asks: *"On average, how many trips has a driver **completed**?"* Only count drivers who completed at least one. One number, rounded to 2 decimals.
    solution: |
      SELECT round(avg(n), 2)
      FROM (SELECT driver_id, count(*) AS n
            FROM trips WHERE status = 'completed'
            GROUP BY driver_id) AS per_driver;
    hints:
      - "Two steps: completed trips per driver, then the average of those numbers."
      - "Put the GROUP BY query in FROM ( … ) AS some_name, and avg() its count column."
      - "SELECT round(avg(n), 2) FROM (SELECT driver_id, count(*) AS n FROM trips WHERE status = 'completed' GROUP BY driver_id) AS per_driver;"
    explain: |
      `avg(count(*))` is not allowed: you can't nest aggregates. A subquery in FROM materialises step 1 as a temporary table, so step 2 can aggregate it.
  - prompt: |
      Growth wants a **histogram**: for each number of trip requests *n*, how many riders made exactly *n* requests? Columns: n, riders. Sort by n.
    solution: |
      SELECT n, count(*)
      FROM (SELECT rider_id, count(*) AS n FROM trips GROUP BY rider_id) AS per_rider
      GROUP BY n
      ORDER BY n;
    ordered: true
    hints:
      - "Inner query: one row per rider with their count n."
      - "Outer query: GROUP BY n and count the riders in each bucket."
      - "SELECT n, count(*) FROM (SELECT rider_id, count(*) AS n FROM trips GROUP BY rider_id) AS per_rider GROUP BY n ORDER BY n;"
    explain: |
      Grouping twice: first riders → counts, then counts → how many riders share each count. This "distribution of a metric" shape is everywhere in analytics.
  - prompt: |
      Pricing wants to know the spread between zones: the **highest** and **lowest** zone-level **average fare** (completed trips), each rounded to 2 decimals.
    solution: |
      SELECT round(max(avg_fare), 2), round(min(avg_fare), 2)
      FROM (SELECT zone_id, avg(fare) AS avg_fare
            FROM trips WHERE status = 'completed'
            GROUP BY zone_id) AS per_zone;
    hints:
      - "First, an average fare per zone. Then the max and min of those averages."
      - "Name the inner average with AS so the outer query can refer to it."
      - "SELECT round(max(avg_fare), 2), round(min(avg_fare), 2) FROM (SELECT zone_id, avg(fare) AS avg_fare FROM trips WHERE status = 'completed' GROUP BY zone_id) AS per_zone;"
    explain: |
      The outer query only sees the inner query's **output columns** (`zone_id`, `avg_fare`): that's why the alias matters.
keyidea:
  - "A subquery in FROM (a **derived table**) is a temporary table built for this query. Give it an alias."
  - "Use it to **aggregate an aggregate**: per-group numbers inside, summary outside."
  - "The outer query can only see the inner query's output columns: name computed ones with AS."
  - "Read inside-out: what table does the inner query produce? Then what does the outer do with it?"
reasoning:
  - kind: bug
    prompt: |
      "Average trips per rider": which of these **does not work**?
    choices:
      - text: "`SELECT avg(count(*)) FROM trips GROUP BY rider_id`"
        sql: SELECT avg(count(*)) FROM trips GROUP BY rider_id;
        fails: true
        correct: true
        why: |
          Aggregates can't be nested in one step: the counts don't exist yet when avg would run. Count per rider first (a derived table or CTE), then average.
      - text: "`SELECT avg(n) FROM (SELECT rider_id, count(*) AS n FROM trips GROUP BY rider_id) AS per_rider`"
        sql: SELECT avg(n) FROM (SELECT rider_id, count(*) AS n FROM trips GROUP BY rider_id) AS per_rider;
        why: Works. Stage 1 counts per rider; stage 2 averages those counts.
      - text: "`SELECT count(*)::numeric / count(DISTINCT rider_id) FROM trips`"
        sql: SELECT count(*)::numeric / count(DISTINCT rider_id) FROM trips;
        why: Works too, as long as you only need the mean. For a median or histogram you still need the per-rider stage.
    takeaway: |
      An aggregate of an aggregate needs **two stages**: per-group numbers, then a summary of them.
video:
  why:
    - show: "How many trips does a typical rider take?"
      say: "Growth asks you this, and it sounds like one question. Listen closely, though. First you have to count the trips for each rider. Then you have to average those counts. That's two steps."
    - show: "You can't average a pile you haven't made"
      say: "And if you try to do both in one go, average of count, Postgres says no. It can't average the piles while it's still making them."
  how:
    - show: "Cook the first dish, then use it"
      say: "So we do it like a kitchen would. Make the first dish, put it on the counter, and use it in the second one. The first query gives us a little table, one row per rider. Then we query that table, as if it had always been there."
      code: |
        SELECT avg(n) FROM (
          SELECT count(*) AS n
          FROM trips GROUP BY rider_id
        ) per_rider
    - show: "Name what's on the counter"
      say: "And label it. If you don't give that count a name, you'll be stuck guessing what the database called it. A short, honest name makes the outer query easy to read."
  recap:
    - show: "Count the steps in the question"
      say: "So when a request feels tricky, don't look for a clever function. Ask, how many steps are really in this sentence? Then do them one at a time."
---
## Why

Growth asks: *"How many trips does a **typical** rider take?"* That's two questions stacked: first *count trips per rider*, then *average those counts*. `avg(count(*))` is an error: aggregates can't be nested. We need to save the first answer as a table, then query **that**.

## What

Any query's result **is a table**. So you can put a query where a table goes: in `FROM`:

```
FROM ( SELECT rider_id, count(*) AS n FROM trips GROUP BY rider_id ) AS per_rider
       └──────────── builds a 300-row table: rider_id | n ────────────┘
```

The outer query treats `per_rider` like any other table: filter it, group it, join it.

```viz
type: steps
steps:
  - caption: "Stage 1 starts from raw trips…"
    say: "We start with the raw trips."
    tables: [{name: trips, cols: [id, rider_id], rows: [[1, 7], [2, 9], [3, 7], [4, 7], [5, 9], [6, 12]]}]
  - caption: "…and the inner query turns them into a small table: one row per rider with their count n."
    say: "The inner query boils them down to one line per rider, with a count."
    tables:
      - {name: trips, cols: [id, rider_id], rows: [[1, 7], [2, 9], [3, 7], [4, 7], [5, 9], [6, 12]], dim: [0, 1, 2, 3, 4, 5]}
      - {name: per_rider, cols: [rider_id, n], rows: [[7, 3], [9, 2], [12, 1]], highlight: [0, 1, 2]}
  - caption: "Stage 2, the outer query, aggregates that table: avg(n) = 2."
    say: "And the outer query takes the average of those counts. A typical rider takes two trips."
    tables:
      - {name: per_rider, cols: [rider_id, n], rows: [[7, 3], [9, 2], [12, 1]]}
      - {name: result, cols: ["avg(n)"], rows: [[2]], highlight: [0]}
```

> **Mental model:** a pipeline. The inner query is stage 1, writing to a temporary table; the outer query is stage 2, reading it.

## How

```sql
SELECT avg(n)
FROM (
  SELECT rider_id, count(*) AS n
  FROM trips
  GROUP BY rider_id
) AS per_rider;
```

## Gotcha

Inner-query columns you don't name get ugly default names (`count`, `avg`, `?column?`). Two unnamed `count(*)`s even collide. **Always alias computed columns** in a derived table: `count(*) AS n`. Next level, CTEs (`WITH`) make multi-stage pipelines much easier to read, same idea, nicer syntax.
