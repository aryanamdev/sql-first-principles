---
level: 2
title: "LEFT JOIN: keep everyone, even without a match"
dataset: rides
example: |
  SELECT d.id, d.name, d.joined_on, t.id AS trip_id
  FROM drivers d
  LEFT JOIN trips t ON t.driver_id = d.id
  WHERE t.id IS NULL;
predict:
  question: "There are 13 surge zones. This INNER JOIN counts trips per zone. How many rows come back?"
  sql: |
    SELECT z.zone, count(*)
    FROM surge_zones z
    JOIN trips t ON t.zone_id = z.id
    GROUP BY z.zone;
  kind: rowcount
exercises:
  - prompt: |
      Expansion team: *"List **every** zone with its number of trip requests, **including zones with zero**."* Columns: zone name, trip count.
    solution: |
      SELECT z.zone, count(t.id)
      FROM surge_zones z
      LEFT JOIN trips t ON t.zone_id = z.id
      GROUP BY z.zone;
    hints:
      - "An inner join drops zones with no trips. Which join keeps every zone?"
      - "LEFT JOIN, and count a column from trips; count(*) would count the empty match as 1."
      - "SELECT z.zone, count(t.id) FROM surge_zones z LEFT JOIN trips t ON t.zone_id = z.id GROUP BY z.zone;"
    explain: |
      `LEFT JOIN` keeps HITEC City even though no trip matches; its trip columns are NULL. `count(t.id)` counts non-NULL ids → **0**. `count(*)` would have said 1, because the zone's row still exists.
  - prompt: |
      Onboarding wants drivers who have **never been assigned a trip**: id, name, joined_on.
    solution: |
      SELECT d.id, d.name, d.joined_on
      FROM drivers d
      LEFT JOIN trips t ON t.driver_id = d.id
      WHERE t.id IS NULL;
    hints:
      - "Keep all drivers, attach their trips, then keep the ones where nothing attached."
      - "After a LEFT JOIN, an unmatched driver has NULL in every trips column."
      - "… LEFT JOIN trips t ON t.driver_id = d.id WHERE t.id IS NULL;"
    explain: |
      The **anti-join** pattern: LEFT JOIN, then `WHERE right_side.id IS NULL`. It finds rows on the left with no partner on the right.
  - prompt: |
      Driver success team: for **every driver**, how many **completed** trips did they do? Show driver id and the count; drivers with none must show **0**.
    solution: |
      SELECT d.id, count(t.id)
      FROM drivers d
      LEFT JOIN trips t ON t.driver_id = d.id AND t.status = 'completed'
      GROUP BY d.id;
    hints:
      - "If you put status = 'completed' in WHERE, what happens to drivers with no trips (status is NULL)?"
      - "Move the status condition into the ON clause, so it decides *what matches*, not *what survives*."
      - "… LEFT JOIN trips t ON t.driver_id = d.id AND t.status = 'completed' GROUP BY d.id;"
    explain: |
      In `ON`, `status = 'completed'` limits **which trips attach**; every driver still survives. In `WHERE`, it would run after the join and delete drivers whose status is NULL, silently turning your LEFT JOIN into an INNER JOIN.
keyidea:
  - "`A LEFT JOIN B` keeps **every row of A**. Where B has no match, B's columns are **NULL**."
  - "**Anti-join:** `LEFT JOIN … WHERE b.id IS NULL` finds rows with no partner."
  - "Count a column from the right table (`count(b.id)`) to get 0 for unmatched rows."
  - "Conditions on the right table go in **ON**; in WHERE they silently turn the LEFT JOIN into an INNER JOIN."
  - "`RIGHT JOIN` is the same thing mirrored. Most people just swap the tables and use LEFT."
reasoning:
  - kind: bug
    prompt: |
      HR wants **every driver** with their number of completed trips, including drivers with none (who should show 0). This returns 55 drivers, but there are 60. Why?
    sql: |
      SELECT d.id, count(t.id)
      FROM drivers d
      LEFT JOIN trips t ON t.driver_id = d.id
      WHERE t.status = 'completed'
      GROUP BY d.id;
    rows: 55
    choices:
      - text: "The WHERE runs after the join. Drivers with no trips have `t.status = NULL`, so the WHERE removes them, turning the LEFT JOIN into an INNER JOIN."
        correct: true
        sql: |
          SELECT d.id, count(t.id)
          FROM drivers d
          LEFT JOIN trips t ON t.driver_id = d.id AND t.status = 'completed'
          GROUP BY d.id;
        rows: 60
        why: |
          Move the condition into **ON**: there it decides *which trips attach*, not *which drivers survive*. Every driver stays; drivers with none get 0.
      - text: "`count(t.id)` should be `count(*)`."
        why: "That would count the NULL-padded row as 1 for drivers with no trips, which is wrong in the other direction."
      - text: "LEFT JOIN doesn't keep unmatched rows when there's a GROUP BY."
        why: "It does. The problem is the WHERE, not the grouping."
      - text: "Five drivers are inactive and Postgres skips inactive rows."
        why: "Postgres has no idea what \"inactive\" means; nothing is skipped unless a condition removes it."
    takeaway: |
      With a LEFT JOIN, conditions on the **right-hand table** go in **ON**. In WHERE they silently delete the unmatched rows you wanted to keep.
---
## Why

Five drivers just joined ZipRide and haven't had a trip. The onboarding team asks *"who hasn't driven yet?"* With an **inner** join, those drivers vanish: they have no partner in `trips`. The question is literally about the rows a join throws away. We need a join that **keeps the unmatched**.

## What

`A LEFT JOIN B` = an inner join, **plus** every row of A that found no match, padded with NULLs.

```viz
type: join
kind: left
on: [id, driver_id]
left: {name: drivers, cols: [id, name], rows: [[1, Ravi], [2, Suresh], [3, Anil]]}
right: {name: trips, cols: [id, driver_id], rows: [[50, 1], [51, 1], [52, 2]]}
```

Anil survives, with NULLs where his trip would be. "Left" = the table written first, the one whose rows are all kept.

## How

```sql
FROM drivers d
LEFT JOIN trips t ON t.driver_id = d.id      -- keep every driver
WHERE t.id IS NULL;                          -- … that matched nothing
```

## Gotcha

```sql
FROM drivers d LEFT JOIN trips t ON t.driver_id = d.id
WHERE t.status = 'completed'   -- 💥 Anil's status is NULL → row removed
```

A WHERE condition on the right table removes the NULL-padded rows: your LEFT JOIN quietly became an INNER JOIN. Put it in the **ON** clause instead.
