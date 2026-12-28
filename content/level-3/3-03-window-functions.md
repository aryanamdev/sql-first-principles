---
level: 3
title: "Window functions: aggregates that keep every row"
dataset: rides
example: |
  SELECT id, zone_id, fare,
         round(avg(fare) OVER (PARTITION BY zone_id), 2) AS zone_avg,
         round(fare - avg(fare) OVER (PARTITION BY zone_id), 2) AS vs_zone
  FROM trips
  WHERE status = 'completed'
  ORDER BY id
  LIMIT 10;
predict:
  question: "GROUP BY would collapse these to 1 row. With OVER (), how many rows come back?"
  sql: |
    SELECT id, count(*) OVER () AS total
    FROM trips
    WHERE status = 'no_driver';
  kind: rowcount
exercises:
  - prompt: |
      Pricing wants every **completed** trip with its fare **and the overall average completed fare** (2 decimals) on the same row. Columns: id, fare, avg_fare.
    solution: |
      SELECT id, fare, round(avg(fare) OVER (), 2)
      FROM trips
      WHERE status = 'completed';
    hints:
      - "GROUP BY would lose the individual trips. You want the aggregate repeated on every row."
      - "Add OVER () after the aggregate. Empty parentheses = the window is all rows."
      - "SELECT id, fare, round(avg(fare) OVER (), 2) FROM trips WHERE status = 'completed';"
    explain: |
      `avg(fare) OVER ()` computes the average over the whole result (after WHERE) and **attaches it to every row** instead of collapsing them.
  - prompt: |
      Now compare each completed trip to **its own zone**: id, zone_id, fare, and fare minus the zone's average fare (2 decimals).
    solution: |
      SELECT id, zone_id, fare, round(fare - avg(fare) OVER (PARTITION BY zone_id), 2)
      FROM trips
      WHERE status = 'completed';
    hints:
      - "Same idea, but the average should be per zone."
      - "PARTITION BY inside OVER splits rows into groups, like GROUP BY without collapsing."
      - "round(fare - avg(fare) OVER (PARTITION BY zone_id), 2)"
    explain: |
      `PARTITION BY zone_id` = "for each row, look only at rows in the same zone". Positive numbers are trips pricier than their zone's average.
  - prompt: |
      Ops wants each driver's **share of their city's completed trips**: driver id, city (from drivers), completed trips, and percentage of the city total (1 decimal). Only drivers with at least one completed trip.
    solution: |
      SELECT d.id, d.city, count(*),
             round(100.0 * count(*) / sum(count(*)) OVER (PARTITION BY d.city), 1)
      FROM trips t
      JOIN drivers d ON d.id = t.driver_id
      WHERE t.status = 'completed'
      GROUP BY d.id, d.city;
    hints:
      - "First GROUP BY driver to get each driver's count. Then you need the city total next to it."
      - "Window functions run **after** GROUP BY, so they can aggregate the grouped counts: sum(count(*)) OVER (PARTITION BY city)."
      - "round(100.0 * count(*) / sum(count(*)) OVER (PARTITION BY d.city), 1)"
    explain: |
      `sum(count(*)) OVER (PARTITION BY d.city)` looks odd but reads cleanly: *count(*)* is each driver's grouped count; *sum(…) OVER (PARTITION BY city)* adds those counts up per city. Windows run after grouping, so this is legal.
keyidea:
  - "`agg(x) OVER (…)` computes an aggregate **without collapsing rows**: every row keeps its identity and gains the aggregate as a new column."
  - "`OVER ()` = window of all rows. `OVER (PARTITION BY col)` = rows sharing col's value."
  - "Execution order: FROM → WHERE → GROUP BY → HAVING → **window functions** → SELECT list → ORDER BY → LIMIT."
  - "Because windows run after GROUP BY, `sum(count(*)) OVER ()` is how you get \"share of total\"."
reasoning:
  - kind: tool
    prompt: |
      Pricing wants **every completed trip** listed next to **its zone's average fare**, to spot overcharges. Which approach fits best?
    choices:
      - text: "`GROUP BY zone_id` with `avg(fare)`"
        why: "GROUP BY collapses the trips into one row per zone. The individual trips, which are the point, disappear."
      - text: "A correlated subquery in SELECT, `(SELECT avg(fare) FROM trips t2 WHERE t2.zone_id = t.zone_id)`"
        why: |
          Gives the right numbers, but recomputes the zone average once **per trip**: thousands of repeated scans for the same handful of values.
      - text: "`avg(fare) OVER (PARTITION BY zone_id)`"
        correct: true
        why: |
          A window function computes each zone's average once and attaches it to every row, without collapsing anything. Exactly "detail row plus group statistic".
      - text: "A self-join of trips to trips on zone_id"
        why: "Joining every trip to every trip in its zone multiplies rows (thousands × thousands) before averaging. Slow and easy to get wrong."
    takeaway: |
      Need the detail rows **and** a group number next to them? That's a **window function**. Need one row per group? GROUP BY.
video:
  why:
    - show: "You, next to your class average"
      say: "Remember getting your marks back at school? Your own score alone doesn't say much. Sixty two. Is that good? You want to see it next to the class average."
    - show: "Group by hides the students"
      say: "Group by can give you the class average. But it does it by squashing the whole class into one line. You're gone. What we want is every student still there, each with the average written beside them."
  how:
    - show: "Look through the window"
      say: "That's a window function. Each row looks out at a group of related rows, does a calculation, and writes the answer down next to itself. Nobody gets squashed."
      code: |
        avg(fare) OVER (PARTITION BY zone_id)
    - show: "Over is the magic word"
      say: "The word to spot is over. An average on its own squashes. An average with over, doesn't. And partition by simply says who's in my class."
    - show: "You can't filter on it yet"
      say: "One thing will catch you out. You can't use it in where, because where runs earlier, before the window has been worked out. So do it in one step, name that step, and filter in the next."
  recap:
    - show: "Keep the detail, add the context"
      say: "So any time someone says, show me each one, compared to its group, you now know what to reach for."
---
## Why

Pricing wants each trip **next to** its zone's average fare, to spot overcharges. GROUP BY gives the averages but **destroys the trips**; joining the averages back requires a derived table and a join. This "detail row + group statistic" need is so common that SQL has a dedicated tool for it.

## What

A **window function** is an aggregate with `OVER (…)` after it. It computes over a *window* of related rows, then writes the answer **onto each row**:

```viz
type: window
partition: zone
order: id
func: "avg:fare"
frame: all
as: "avg(fare) OVER (PARTITION BY zone)"
table:
  name: trips
  cols: [id, zone, fare]
  rows: [[1, 1, 300], [2, 1, 200], [3, 2, 180], [4, 2, 220], [5, 1, 250]]
```

Three rows in, three rows out. Compare GROUP BY: three rows in, two rows out.

> **Mental model:** GROUP BY folds rows into one. A window function lets each row **look around** at its neighbours while staying itself.

In the execution order, windows run **late**: after WHERE, GROUP BY and HAVING, just before the final SELECT list and ORDER BY.

## How

```sql
SELECT id, fare,
       avg(fare) OVER ()                     AS overall_avg,
       avg(fare) OVER (PARTITION BY zone_id) AS zone_avg
FROM trips
WHERE status = 'completed';
```

## Gotcha

Because windows run after WHERE, you **can't filter on them in WHERE**:

```sql
WHERE fare > avg(fare) OVER (PARTITION BY zone_id)   -- ERROR
```

Compute the window in a CTE, then filter the CTE in the outer query. That's the pattern for every "rows above their group's average" question.
