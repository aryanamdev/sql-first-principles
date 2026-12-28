---
level: 3
title: "ROW_NUMBER: top-N per group"
dataset: rides
example: |
  -- Number each rider's trips in time order, then keep #1: everyone's first trip.
  WITH numbered AS (
    SELECT rider_id, id, requested_at,
           row_number() OVER (PARTITION BY rider_id ORDER BY requested_at) AS n
    FROM trips
  )
  SELECT rider_id, id, requested_at
  FROM numbered
  WHERE n = 1
  ORDER BY rider_id
  LIMIT 10;
predict:
  question: "Will this run? It filters on the window function's alias in WHERE."
  sql: |
    SELECT id, row_number() OVER (ORDER BY fare DESC) AS rn
    FROM trips
    WHERE rn <= 3;
  kind: error
exercises:
  - prompt: |
      Growth wants every rider's **first trip request**: rider_id, trip id, requested_at.
    solution: |
      WITH numbered AS (
        SELECT rider_id, id, requested_at,
               row_number() OVER (PARTITION BY rider_id ORDER BY requested_at) AS n
        FROM trips
      )
      SELECT rider_id, id, requested_at FROM numbered WHERE n = 1;
    hints:
      - "Number each rider's trips 1, 2, 3… by time, then keep number 1."
      - "row_number() OVER (PARTITION BY rider_id ORDER BY requested_at), in a CTE; filter outside."
      - "WITH numbered AS (SELECT rider_id, id, requested_at, row_number() OVER (PARTITION BY rider_id ORDER BY requested_at) AS n FROM trips) SELECT rider_id, id, requested_at FROM numbered WHERE n = 1;"
    explain: |
      `PARTITION BY rider_id` restarts the numbering for each rider; `ORDER BY requested_at` decides who gets 1. The filter must be outside, because WHERE runs before window functions.
  - prompt: |
      Marketing wants the **3 longest completed trips in each city** (city from the zone). Ties on distance: lower trip id first. Columns: city, trip id, distance_km.
    solution: |
      WITH ranked AS (
        SELECT z.city, t.id, t.distance_km,
               row_number() OVER (PARTITION BY z.city ORDER BY t.distance_km DESC, t.id) AS n
        FROM trips t JOIN surge_zones z ON z.id = t.zone_id
        WHERE t.status = 'completed'
      )
      SELECT city, id, distance_km FROM ranked WHERE n <= 3;
    hints:
      - "Top-N per group: partition by the group, order by the metric, keep n <= N."
      - "The tie-breaker goes into the window's ORDER BY: ORDER BY distance_km DESC, id."
      - "… row_number() OVER (PARTITION BY z.city ORDER BY t.distance_km DESC, t.id) AS n … WHERE n <= 3"
    explain: |
      This is the classic **top-N per group** pattern. Without the `t.id` tie-breaker, two trips of equal distance could swap places between runs, and "the top 3" would change.
  - prompt: |
      Driver rewards: find each driver's **10th completed trip** (by requested_at; ties by trip id), the trip that unlocks a bonus. Columns: driver_id, trip id.
    solution: |
      WITH numbered AS (
        SELECT driver_id, id,
               row_number() OVER (PARTITION BY driver_id ORDER BY requested_at, id) AS n
        FROM trips
        WHERE status = 'completed'
      )
      SELECT driver_id, id FROM numbered WHERE n = 10;
    hints:
      - "Only completed trips count, so filter them before numbering."
      - "Number each driver's completed trips chronologically, then keep n = 10."
      - "WITH numbered AS (SELECT driver_id, id, row_number() OVER (PARTITION BY driver_id ORDER BY requested_at, id) AS n FROM trips WHERE status = 'completed') SELECT driver_id, id FROM numbered WHERE n = 10;"
    explain: |
      WHERE runs before the window, so the numbering only sees completed trips. Drivers with fewer than 10 completed trips simply have no n = 10 row.
keyidea:
  - "`row_number() OVER (PARTITION BY g ORDER BY x)` numbers rows 1, 2, 3… within each group."
  - "**Top-N per group:** number in a CTE, then `WHERE n <= N` outside (WHERE can't see window results)."
  - "Always add a **tie-breaker** (usually the id) to the window's ORDER BY, or results can change between runs."
  - "`n = 1` gives the first/latest row per group: first purchase, latest status, most recent login."
reasoning:
  - kind: bug
    prompt: |
      "Latest trip per rider" with `row_number() OVER (PARTITION BY rider_id ORDER BY requested_at DESC)` could give **different answers on different runs** if a rider has two trips at the same moment. Why?
    choices:
      - text: "Two trips at the **same timestamp** are a tie. With a tie, row_number picks one arbitrarily. Add a tie-breaker: `ORDER BY requested_at DESC, id DESC`."
        correct: true
        sql: |
          SELECT rider_id, id FROM (
            SELECT rider_id, id, row_number() OVER (PARTITION BY rider_id ORDER BY requested_at DESC, id DESC) AS rn
            FROM trips) t
          WHERE rn = 1;
        why: A unique column at the end of ORDER BY makes the ranking deterministic.
      - text: row_number is random by design.
        why: It's deterministic whenever the ORDER BY has no ties.
      - text: PARTITION BY should be GROUP BY.
        why: GROUP BY would collapse the rows; you need the window to keep them and number them.
    takeaway: |
      Ranking? End the ORDER BY with a **unique column** so ties can't make results flicker.
video:
  why:
    - show: "The top three, in each city"
      say: "Give me the three longest trips. Easy, sort and limit. Now give me the three longest trips in each city. Suddenly limit is no help at all, because limit counts to three once, and then goes home."
  how:
    - show: "Take a number, please"
      say: "Think of a clinic where every doctor has their own queue. In each queue, people get a number. One, two, three. A new queue starts again at one. That's row number."
      code: |
        row_number() OVER (
          PARTITION BY city
          ORDER BY distance_km DESC, id
        ) AS n
    - show: "Then keep the first few"
      say: "Once everyone has a number, the hard part's over. Keep the rows where the number is three or less. You do that in a second step, because the numbers have to exist before you can filter on them."
    - show: "It never shares a number"
      say: "And row number never gives two people the same number. Even if two trips are exactly as long. One gets three, the other gets four, and unless you added a tie breaker, it's basically a coin toss."
  recap:
    - show: "The most useful pattern in this course"
      say: "If you only take one pattern to an interview, take this one. Latest order per customer. First login per user. Best seller per region. It's all the same thing. Number them, then keep number one."
---
## Why

The ops manager asks for *"the 3 longest trips **in each city**"*. `ORDER BY distance_km DESC LIMIT 3` gives the 3 longest **overall**. LIMIT knows nothing about groups. "First / latest / top N **per something**" is one of the most frequently asked SQL questions, in analytics and in interviews.

## What

`row_number()` is a window function that **numbers rows** inside each partition, in the order you specify:

```viz
type: window
partition: city
order: km desc
func: row_number
as: "row_number()"
table:
  name: trips
  cols: [trip, city, km]
  rows: [[88, Delhi, 23.4], [12, Delhi, 22.9], [55, Mumbai, 23.5], [301, Delhi, 22.1], [7, Delhi, 21.8], [64, Mumbai, 20.2]]
```

Then keep rows with number ≤ 3.

## How

```sql
WITH ranked AS (
  SELECT …, row_number() OVER (PARTITION BY grp ORDER BY metric DESC, id) AS n
  FROM …
)
SELECT … FROM ranked WHERE n <= 3;
```

## Gotcha

`row_number()` **always** gives distinct numbers, even for ties. Two trips both at 23.4 km get 1 and 2, decided arbitrarily unless you add a tie-breaker. If the request says "ties included", row_number is the wrong tool. That's next lesson.
