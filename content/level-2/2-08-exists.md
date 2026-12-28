---
level: 2
title: "EXISTS and the NOT IN trap"
dataset: rides
example: |
  -- Drivers who received at least one 1-star rating.
  SELECT d.id, d.name
  FROM drivers d
  WHERE EXISTS (
    SELECT 1
    FROM trips t JOIN ratings r ON r.trip_id = t.id
    WHERE t.driver_id = d.id AND r.stars = 1
  );
predict:
  question: "Five drivers have never had a trip. What count does this `NOT IN` query return?"
  sql: |
    SELECT count(*) FROM drivers
    WHERE id NOT IN (SELECT driver_id FROM trips);
  kind: value
exercises:
  - prompt: |
      Onboarding wants drivers with **no trips at all**: id and name. Some trips have no driver (`driver_id` is NULL), so be careful.
    solution: |
      SELECT d.id, d.name FROM drivers d
      WHERE NOT EXISTS (SELECT 1 FROM trips t WHERE t.driver_id = d.id);
    hints:
      - "Did you try NOT IN? Run the predict box above to see why it fails here."
      - "NOT EXISTS asks 'is there no matching row?' and is NULL-safe."
      - "… WHERE NOT EXISTS (SELECT 1 FROM trips t WHERE t.driver_id = d.id);"
    explain: |
      `NOT EXISTS` only cares whether **any row** matches `t.driver_id = d.id`. NULL driver_ids never match, so they simply don't count, instead of poisoning the whole result like they do with `NOT IN`.
  - prompt: |
      Quality team: drivers who **have completed trips** but have **never received a 5-star rating**. Show id and name.
    solution: |
      SELECT d.id, d.name FROM drivers d
      WHERE EXISTS (SELECT 1 FROM trips t WHERE t.driver_id = d.id AND t.status = 'completed')
        AND NOT EXISTS (
          SELECT 1 FROM trips t JOIN ratings r ON r.trip_id = t.id
          WHERE t.driver_id = d.id AND r.stars = 5
        );
    hints:
      - "Two conditions about other tables: one must exist, one must not."
      - "EXISTS (completed trip for this driver) AND NOT EXISTS (5-star rating on one of their trips)."
      - "The second subquery joins trips to ratings: … NOT EXISTS (SELECT 1 FROM trips t JOIN ratings r ON r.trip_id = t.id WHERE t.driver_id = d.id AND r.stars = 5)"
    explain: |
      Each subquery is **correlated**: it mentions `d.id` from the outer query, so it's re-asked for every driver. Combining EXISTS and NOT EXISTS reads almost like the English request.
  - prompt: |
      Finance wants zones where **at least one trip** had a fare **above ₹500**: just the zone name.
    solution: |
      SELECT z.zone FROM surge_zones z
      WHERE EXISTS (SELECT 1 FROM trips t WHERE t.zone_id = z.id AND t.fare > 500);
    hints:
      - "One row per zone, so don't JOIN to trips (that would repeat zones)."
      - "WHERE EXISTS (SELECT 1 FROM trips … for this zone … fare > 500)"
      - "SELECT z.zone FROM surge_zones z WHERE EXISTS (SELECT 1 FROM trips t WHERE t.zone_id = z.id AND t.fare > 500);"
    explain: |
      A JOIN would return a zone once **per** expensive trip. `EXISTS` returns each zone once: it stops at the first match.
keyidea:
  - "`EXISTS (subquery)` is true if the subquery returns **at least one row**. What it selects doesn't matter (`SELECT 1` is the convention)."
  - "A **correlated** subquery refers to the outer row (`t.driver_id = d.id`) and is evaluated per outer row."
  - "`x NOT IN (list)` returns **no rows at all** if the list contains a NULL. Use `NOT EXISTS` instead."
  - "EXISTS never duplicates outer rows, unlike a JOIN."
reasoning:
  - kind: bug
    prompt: |
      Three ways to find **drivers who have never had a trip**. Some trips have no driver yet (`driver_id` is NULL). Which one returns the **wrong** answer?
    choices:
      - text: "`WHERE id NOT IN (SELECT driver_id FROM trips)`"
        sql: "SELECT count(*) FROM drivers WHERE id NOT IN (SELECT driver_id FROM trips);"
        correct: true
        why: |
          Returns **0**. One NULL in the list makes `id NOT IN (…)` unknown for every driver, so WHERE keeps nobody. No error, just a wrong answer.
      - text: "`WHERE NOT EXISTS (SELECT 1 FROM trips t WHERE t.driver_id = d.id)`"
        sql: "SELECT count(*) FROM drivers d WHERE NOT EXISTS (SELECT 1 FROM trips t WHERE t.driver_id = d.id);"
        why: "Correct (5). It only asks whether a matching row exists; NULL driver_ids never match, so they're harmless."
      - text: "`LEFT JOIN trips t ON t.driver_id = d.id WHERE t.id IS NULL`"
        sql: "SELECT count(*) FROM drivers d LEFT JOIN trips t ON t.driver_id = d.id WHERE t.id IS NULL;"
        why: "Correct (5). The anti-join: keep drivers whose join found nothing."
    takeaway: |
      Never use `NOT IN (subquery)` on a column that can be NULL. Use **NOT EXISTS** (or the LEFT JOIN anti-join).
video:
  why:
    - show: "Five drivers, zero rows"
      say: "Remember our five new drivers with no trips? Let's ask for them in plain English. Drivers whose id is not in the trips table. You write exactly that. And you get nothing. Not five. Zero."
    - show: "One blank ruins it"
      say: "No error. It's just wrong. And the reason is one trip, somewhere, with no driver recorded. A single null. So the database checks: is driver nine different from every one of these? Different from this one, yes, this one, yes, this unknown one? Can't say. And can't say isn't yes, so the driver is dropped. All of them are."
  how:
    - show: "Ask a simpler question"
      say: "Let's ask it a better way. For each driver, does at least one trip exist? That's all we want to know. Yes or no. Exists never gives you a don't know."
      code: |
        WHERE NOT EXISTS (
          SELECT 1 FROM trips t
          WHERE t.driver_id = d.id)
    - show: "It stops at the first one"
      say: "It's also a bit lazy, in the best way. If you want to know whether there's milk in the fridge, you don't count every carton. You open the door, see one, and close it. Exists does the same."
  recap:
    - show: "Make it a reflex"
      say: "So here's a rule you can follow without thinking. Never write not in with a subquery. Write not exists. One day it'll save you from a very confident, very wrong report."
---
## Why

*"Which drivers have never had a trip?"* The natural English is *"drivers whose id is **not in** the trips table"*, and `NOT IN` returns **zero rows** on ZipRide, even though five drivers have no trips. No error, just a wrong answer. Understanding why requires NULL logic from Level 1, and the fix is a new tool: `EXISTS`.

## What

**Why NOT IN breaks.** Some trips have `driver_id = NULL` (nobody accepted). So the list contains a NULL:

```
57 NOT IN (1, 2, …, NULL)
= 57 <> 1 AND 57 <> 2 AND … AND 57 <> NULL
= true AND true AND … AND unknown
= unknown   →  WHERE drops the row
```

One NULL in the list makes `NOT IN` unknown for **every** row.

```viz
type: filter
condition: "id NOT IN (1, 2, NULL)"
table:
  name: drivers
  cols: [id, name]
  rows: [[1, Ravi], [2, Suresh], [57, Ajay]]
results: [false, false, null]
```

**EXISTS** asks a yes/no question: *does this subquery return any row?*

```sql
WHERE NOT EXISTS (SELECT 1 FROM trips t WHERE t.driver_id = d.id)
```

For driver 57 the subquery finds nothing → `NOT EXISTS` is **true**. NULLs never match `=`, so they're harmless.

> **Mental model:** EXISTS sends a scout into another table for each row: "find me at least one match." It reports back only yes or no.

## How

```sql
SELECT … FROM outer_table o
WHERE [NOT] EXISTS (
  SELECT 1 FROM other_table x
  WHERE x.fk = o.id         -- the correlation
    AND …                   -- extra conditions
);
```

## Gotcha

Only `NOT IN` is dangerous: `IN` with NULLs still finds real matches. Rule of thumb: **never use NOT IN with a subquery**; use NOT EXISTS (or the LEFT JOIN … IS NULL anti-join from earlier).
