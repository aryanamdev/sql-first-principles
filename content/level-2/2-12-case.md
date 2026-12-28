---
level: 2
title: "CASE: if/else inside a query"
dataset: rides
example: |
  SELECT id, distance_km,
         CASE
           WHEN distance_km < 5  THEN 'short'
           WHEN distance_km < 15 THEN 'medium'
           ELSE 'long'
         END AS band
  FROM trips
  LIMIT 10;
predict:
  question: "Remember three-valued logic. What does this return?"
  sql: |
    SELECT CASE WHEN NULL = NULL THEN 'equal' ELSE 'not equal' END;
  kind: value
exercises:
  - prompt: |
      Pricing wants every **completed** trip labelled by distance: `short` (under 5 km), `medium` (5 to under 15 km), `long` (15 km+). Columns: trip id, band.
    solution: |
      SELECT id,
             CASE WHEN distance_km < 5 THEN 'short'
                  WHEN distance_km < 15 THEN 'medium'
                  ELSE 'long' END
      FROM trips
      WHERE status = 'completed';
    hints:
      - "CASE WHEN … THEN … WHEN … THEN … ELSE … END"
      - "Branches are checked top to bottom; the first true one wins, so the second branch only needs < 15."
      - "SELECT id, CASE WHEN distance_km < 5 THEN 'short' WHEN distance_km < 15 THEN 'medium' ELSE 'long' END FROM trips WHERE status = 'completed';"
    explain: |
      Because the first matching `WHEN` wins, `distance_km < 15` in the second branch effectively means "5 to under 15".
  - prompt: |
      Now **count all trip requests per band** (same bands, every status). Columns: band, count.
    solution: |
      SELECT CASE WHEN distance_km < 5 THEN 'short'
                  WHEN distance_km < 15 THEN 'medium'
                  ELSE 'long' END AS band,
             count(*)
      FROM trips
      GROUP BY band;
    hints:
      - "A CASE expression can be grouped like any column."
      - "Give it an alias and GROUP BY the alias (Postgres allows that)."
      - "SELECT CASE … END AS band, count(*) FROM trips GROUP BY band;"
    explain: |
      You just created a category that doesn't exist in the data, then grouped by it. That's how most "segments" in dashboards are built.
  - prompt: |
      Ops wants **one row per zone_id** with two columns side by side: the number of **completed** trips and the number of trips **cancelled by anyone** (rider or driver). Columns: zone_id, completed, cancelled.
    solution: |
      SELECT zone_id,
             count(CASE WHEN status = 'completed' THEN 1 END),
             count(CASE WHEN status LIKE 'cancelled%' THEN 1 END)
      FROM trips
      GROUP BY zone_id;
    hints:
      - "GROUP BY zone_id gives one row per zone; you need two different counts in it."
      - "count() ignores NULLs. A CASE without ELSE returns NULL when nothing matches."
      - "count(CASE WHEN status = 'completed' THEN 1 END), count(CASE WHEN status LIKE 'cancelled%' THEN 1 END)"
    explain: |
      **Conditional aggregation**: the CASE turns each row into 1 (counted) or NULL (ignored). Each `count(CASE …)` counts a different subset of the same bucket.
keyidea:
  - "`CASE WHEN cond THEN x … ELSE y END` is SQL's if/else. It returns a value, so it goes anywhere a value can."
  - "Branches are tested **top to bottom**; the first true one wins."
  - "No ELSE means NULL when nothing matches."
  - "**Conditional aggregation:** `count(CASE WHEN … THEN 1 END)` or `sum(CASE WHEN … THEN x ELSE 0 END)` counts a subset inside each group."
reasoning:
  - kind: bug
    prompt: |
      Distance bands come out as only 'medium' and 'long'; no trip is ever 'short'. Why?
    sql: |
      SELECT DISTINCT CASE WHEN distance_km < 15 THEN 'medium'
                           WHEN distance_km < 5 THEN 'short'
                           ELSE 'long' END
      FROM trips;
    rows: 2
    choices:
      - text: "CASE stops at the **first** true branch. A 3 km trip is also `< 15`, so it's labelled medium before the short branch is ever checked."
        correct: true
        sql: |
          SELECT DISTINCT CASE WHEN distance_km < 5 THEN 'short'
                               WHEN distance_km < 15 THEN 'medium'
                               ELSE 'long' END
          FROM trips;
        rows: 3
        why: Order branches from the **narrowest** condition to the widest.
      - text: There are no trips under 5 km.
        why: There are plenty; run the corrected version.
      - text: DISTINCT removes the short label.
        why: DISTINCT only removes duplicates of labels that were produced; 'short' was never produced.
    takeaway: |
      In CASE, **order matters**: narrowest condition first.
video:
  why:
    - show: "People don't think in kilometres"
      say: "The database says seven point three kilometres. The pricing team says, is that a short trip or a medium one? People think in labels. Databases store numbers. Somebody has to translate, and that's you."
  how:
    - show: "If this, then that"
      say: "So we use case. It's just how you'd explain it to a friend. If it's under five, call it short. If it's under fifteen, call it medium. Otherwise, call it long."
      code: |
        CASE WHEN distance_km < 5  THEN 'short'
             WHEN distance_km < 15 THEN 'medium'
             ELSE 'long' END
    - show: "It stops at the first yes"
      say: "And it reads from the top, and stops at the first yes. So order matters a lot. Put under fifteen first, and every short trip gets called medium, because five is also under fifteen. The second line never even gets looked at."
    - show: "Don't forget the rest"
      say: "And what if nothing matches, and you didn't write an else? You get a null. Quietly. So always write the else, even if you're certain it'll never be needed."
  recap:
    - show: "Strictest first"
      say: "Put your narrowest rule at the top, your catch all at the bottom, and test one value right on each border."
---
## Why

Pricing thinks in **bands** (short, medium, long trips) but the database stores exact kilometres. Ops wants completed and cancelled trips **side by side** in one row per zone, but `status` is a single column. We need logic: *if this, then that*.

## What

`CASE` evaluates conditions top to bottom and returns the value of the first one that's true:

```
CASE
  WHEN distance_km < 5  THEN 'short'    ← 3.2 km stops here
  WHEN distance_km < 15 THEN 'medium'   ← 9.0 km stops here
  ELSE 'long'                           ← everything else
END
```

It's an **expression**: it produces one value per row, just like `price * 2` does. So you can use it in SELECT, WHERE, GROUP BY, ORDER BY, and **inside aggregates**.

```viz
type: steps
steps:
  - caption: "Each trip has an exact distance…"
    say: "Every trip has its exact distance. Precise, but not very friendly."
    tables: [{name: trips, cols: [id, distance_km], rows: [[1, 3.2], [2, 9.0], [3, 18.5], [4, 4.9], [5, 15.0]]}]
  - caption: "…CASE checks the branches top to bottom and writes a label into a new column. First true branch wins."
    say: "For each one, case goes down the list, and stops at the first line that's true. And that's the label it gets."
    tables: [{name: result, cols: [id, distance_km, band], rows: [[1, 3.2, short], [2, 9.0, medium], [3, 18.5, long], [4, 4.9, short], [5, 15.0, long]], highlight: [0, 3]}]
```

## How

```sql
SELECT zone_id,
       count(CASE WHEN status = 'completed' THEN 1 END) AS completed,
       sum(CASE WHEN status = 'completed' THEN fare ELSE 0 END) AS revenue
FROM trips
GROUP BY zone_id;
```

## Gotcha

Order matters. This is a bug:

```sql
CASE WHEN distance_km < 15 THEN 'medium'
     WHEN distance_km < 5  THEN 'short'   -- never reached!
     ELSE 'long' END
```

Every short trip is also < 15, so it stops at the first branch. Write the **narrowest** condition first.
