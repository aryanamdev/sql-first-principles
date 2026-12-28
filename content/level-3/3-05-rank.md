---
level: 3
title: "RANK and DENSE_RANK: handling ties"
dataset: rides
example: |
  WITH may AS (
    SELECT driver_id, count(*) AS trips
    FROM trips
    WHERE status = 'completed' AND requested_at >= '2024-05-01' AND requested_at < '2024-06-01'
    GROUP BY driver_id
  )
  SELECT driver_id, trips,
         row_number() OVER (ORDER BY trips DESC, driver_id) AS row_num,
         rank()       OVER (ORDER BY trips DESC) AS rnk,
         dense_rank() OVER (ORDER BY trips DESC) AS dense
  FROM may
  ORDER BY trips DESC, driver_id
  LIMIT 12;
predict:
  question: "Values 30, 20, 20, 10 ranked highest first. What rank() does 10 get?"
  sql: |
    SELECT rank() OVER (ORDER BY x DESC)
    FROM (VALUES (30), (20), (20), (10)) AS v(x)
    ORDER BY x
    LIMIT 1;
  kind: value
exercises:
  - prompt: |
      The ops manager wants the **top 5 drivers by completed trips in May 2024, ties included**. Columns: driver_id, trips.
    solution: |
      WITH may AS (
        SELECT driver_id, count(*) AS trips
        FROM trips
        WHERE status = 'completed' AND requested_at >= '2024-05-01' AND requested_at < '2024-06-01'
        GROUP BY driver_id
      ),
      ranked AS (
        SELECT driver_id, trips, rank() OVER (ORDER BY trips DESC) AS r FROM may
      )
      SELECT driver_id, trips FROM ranked WHERE r <= 5;
    hints:
      - "LIMIT 5 would cut a tie at 5th place arbitrarily."
      - "rank() gives tied rows the same rank. Keep rank <= 5."
      - "… rank() OVER (ORDER BY trips DESC) AS r … WHERE r <= 5"
    explain: |
      If two drivers tie for 5th, both have rank 5 and both appear. That's what "ties included" means. You may get more than 5 rows, and that's correct.
  - prompt: |
      Expansion wants, **in each city**, the zone(s) with the **most trip requests**, ties included. Columns: city, zone, requests.
    solution: |
      WITH per_zone AS (
        SELECT z.city, z.zone, count(*) AS requests
        FROM trips t JOIN surge_zones z ON z.id = t.zone_id
        GROUP BY z.city, z.zone
      ),
      ranked AS (
        SELECT *, rank() OVER (PARTITION BY city ORDER BY requests DESC) AS r FROM per_zone
      )
      SELECT city, zone, requests FROM ranked WHERE r = 1;
    hints:
      - "Count per zone first, then rank zones within each city."
      - "rank() OVER (PARTITION BY city ORDER BY requests DESC), keep r = 1."
      - "WITH per_zone AS (…GROUP BY z.city, z.zone), ranked AS (SELECT *, rank() OVER (PARTITION BY city ORDER BY requests DESC) AS r FROM per_zone) SELECT city, zone, requests FROM ranked WHERE r = 1;"
    explain: |
      Windows can partition too: ranks restart per city. `r = 1` with rank() returns every zone tied for first.
  - prompt: |
      HR wants the drivers with the **3 highest distinct numbers of completed trips** over the whole half-year (e.g. if counts are 90, 90, 88, 85, 85, 80 → keep 90, 90, 88, 85, 85). Columns: driver_id, trips.
    solution: |
      WITH per_driver AS (
        SELECT driver_id, count(*) AS trips
        FROM trips WHERE status = 'completed'
        GROUP BY driver_id
      ),
      ranked AS (
        SELECT driver_id, trips, dense_rank() OVER (ORDER BY trips DESC) AS r FROM per_driver
      )
      SELECT driver_id, trips FROM ranked WHERE r <= 3;
    hints:
      - "\"3 highest distinct values\" means ties share a rank and no numbers are skipped."
      - "rank() would skip numbers after a tie (1, 1, 3). dense_rank() doesn't (1, 1, 2)."
      - "… dense_rank() OVER (ORDER BY trips DESC) AS r … WHERE r <= 3"
    explain: |
      With rank(), a tie at the top would push the next value to rank 3 and you'd only get 2 distinct values. dense_rank() counts **distinct values**, never leaving gaps.
keyidea:
  - "`row_number()`: 1, 2, 3, 4 always unique (ties broken arbitrarily)."
  - "`rank()`: 1, 2, 2, 4: ties share a rank, then it **skips**. Use for \"top N, ties included\"."
  - "`dense_rank()`: 1, 2, 2, 3: ties share, **no gaps**. Use for \"top N distinct values\"."
  - "All three take `PARTITION BY` for per-group ranking, and all are filtered in an outer query."
reasoning:
  - kind: tool
    prompt: |
      The request: *"the top 3 drivers in each city by completed trips, **ties included**"*. Which numbering function?
    choices:
      - text: "`row_number()` and keep `<= 3`"
        why: "Gives tied drivers different numbers, so a driver tied for 3rd can be cut arbitrarily. \"Ties included\" rules it out."
      - text: "`rank()` and keep `<= 3`"
        correct: true
        why: |
          Ties share a rank (1, 2, 3, 3), so everyone tied for third place stays. It may return more than 3 rows per city, which is exactly what "ties included" means.
      - text: "`dense_rank()` and keep `<= 3`"
        why: |
          Keeps the top 3 **distinct values**: if many drivers tie, you could get 8 drivers across three trip counts. That answers "the 3 highest scores", a different question.
      - text: "`ORDER BY trips DESC LIMIT 3`"
        why: "Top 3 overall, not per city, and ties are cut arbitrarily."
    takeaway: |
      Read the request: exactly N rows → `row_number`; top N **with ties** → `rank`; top N **values** → `dense_rank`.
video:
  why:
    - show: "The driver who missed an award"
      say: "ZipRide gives an award to its top five drivers. Two people are tied for fifth, with twelve trips each. Your query picks one. The next morning, the other one is standing at your desk. What do you tell him?"
  how:
    - show: "Same score, same rank"
      say: "Rank would have saved you. It gives equal scores equal places. Like in a race: if two people share second place, both get silver, and the next person is fourth. Nobody's third."
    - show: "No gaps, please"
      say: "Dense rank is nearly the same, except it doesn't leave a hole. Two people in second, and the next one is third. Which one do you want? It depends what you're counting. People, or scores."
    - show: "So, listen to the request"
      say: "Exactly five rows, no matter what? Use row number. The top five, and be fair about ties? Use rank. The three highest scores, however many people got them? Use dense rank. The English tells you, if you listen."
  recap:
    - show: "The second highest salary"
      say: "And that famous interview question, the second highest salary? They're really checking if you'll ask about ties. If two people share the highest, then the second highest is the next different number. Dense rank, equals two."
---
## Why

*"Top 5 drivers by completed trips in May, **ties included**."* If drivers #5 and #6 both completed 12 trips, `LIMIT 5` drops one of them at random, and an angry driver asks why they didn't get the award. Rankings in the real world have ties, and the request tells you how to treat them.

## What

Three numbering functions, same window, different tie rules:

| trips | row_number | rank | dense_rank |
|---|---|---|---|
| 17 | 1 | 1 | 1 |
| 15 | 2 | 2 | 2 |
| 14 | 3 | 3 | 3 |
| 14 | 4 | 3 | 3 |
| 12 | 5 | 5 | 4 |

- **row_number** pretends ties don't exist.
- **rank** is sports ranking: two silver medals, no bronze.
- **dense_rank** ranks the distinct values.

```viz
type: window
order: trips desc
func: rank
as: "rank()"
table:
  name: drivers
  cols: [driver_id, trips]
  rows: [[25, 17], [21, 15], [37, 14], [2, 14], [13, 12]]
```

## How

```sql
WITH ranked AS (
  SELECT driver_id, trips, rank() OVER (ORDER BY trips DESC) AS r
  FROM per_driver
)
SELECT * FROM ranked WHERE r <= 5;
```

## Gotcha

Translate the English carefully:

- "top 5 drivers" (exactly 5 rows) → row_number with a tie-breaker
- "top 5, ties included" → rank
- "the 3 highest scores" (values) → dense_rank

Interviewers love *"the 2nd highest salary"*: that's `dense_rank() = 2`, not `OFFSET 1`, which fails when the top salary is tied.
