---
level: 2
title: "CROSS JOIN and self-joins: every combination"
dataset: rides
example: |
  -- A made-up table of distances, crossed with the Bangalore zones.
  SELECT z.zone, d.km, round((40 + d.km * 14) * z.multiplier, 2) AS est_fare
  FROM surge_zones z
  CROSS JOIN (VALUES (5), (10), (20)) AS d(km)
  WHERE z.city = 'Bangalore'
  ORDER BY z.zone, d.km;
predict:
  question: "There are 13 zones and 4 vehicle types in the VALUES list. How many rows?"
  sql: |
    SELECT z.zone, v.vehicle
    FROM surge_zones z
    CROSS JOIN (VALUES ('bike'), ('auto'), ('mini'), ('sedan')) AS v(vehicle);
  kind: rowcount
exercises:
  - prompt: |
      Marketing wants a **fare card for Mumbai**: for every Mumbai zone and each distance of **3, 8 and 15 km**, the estimated fare `(40 + km × 14) × multiplier`, rounded to 2 decimals. Columns: zone, km, fare.
    solution: |
      SELECT z.zone, d.km, round((40 + d.km * 14) * z.multiplier, 2)
      FROM surge_zones z
      CROSS JOIN (VALUES (3), (8), (15)) AS d(km)
      WHERE z.city = 'Mumbai';
    hints:
      - "You need every zone paired with every distance, and the distances aren't in any table."
      - "Make them with VALUES (3), (8), (15) AS d(km), and CROSS JOIN it."
      - "SELECT z.zone, d.km, round((40 + d.km * 14) * z.multiplier, 2) FROM surge_zones z CROSS JOIN (VALUES (3), (8), (15)) AS d(km) WHERE z.city = 'Mumbai';"
    explain: |
      4 Mumbai zones × 3 distances = 12 rows. `VALUES` builds a tiny table on the spot; `AS d(km)` names it and its column.
  - prompt: |
      Pricing is designing a zone-to-zone matrix for **Delhi**. List every **pair** of different Delhi zones **once** (A–B but not also B–A). Columns: first zone, second zone: put the alphabetically smaller zone first.
    solution: |
      SELECT a.zone, b.zone
      FROM surge_zones a
      CROSS JOIN surge_zones b
      WHERE a.city = 'Delhi' AND b.city = 'Delhi' AND a.zone < b.zone;
    hints:
      - "Pair the table with itself: give the two copies different aliases."
      - "a.zone <> b.zone removes self-pairs, but still keeps both A–B and B–A. Which comparison keeps only one?"
      - "… FROM surge_zones a CROSS JOIN surge_zones b WHERE a.city = 'Delhi' AND b.city = 'Delhi' AND a.zone < b.zone;"
    explain: |
      A **self-join**: the same table twice under two aliases. 4 zones give 16 combinations; `a.zone < b.zone` keeps only the 6 unique pairs (no self-pairs, no mirrored duplicates).
  - prompt: |
      Ops wants a **complete grid**: every zone × every vehicle type (`bike`, `auto`, `mini`, `sedan`) with the number of **completed** trips, **0** where there are none. Columns: zone, vehicle, trips.
    solution: |
      SELECT z.zone, v.vehicle, count(t.id)
      FROM surge_zones z
      CROSS JOIN (VALUES ('bike'), ('auto'), ('mini'), ('sedan')) AS v(vehicle)
      LEFT JOIN drivers d ON d.vehicle = v.vehicle
      LEFT JOIN trips t ON t.driver_id = d.id AND t.zone_id = z.id AND t.status = 'completed'
      GROUP BY z.zone, v.vehicle;
    hints:
      - "First build the empty grid (zones CROSS JOIN vehicles), then attach trips with LEFT JOINs so empty cells survive."
      - "Vehicle type lives on drivers: LEFT JOIN drivers ON vehicle, then LEFT JOIN trips ON driver AND zone AND status."
      - "… CROSS JOIN (VALUES ('bike'), ('auto'), ('mini'), ('sedan')) AS v(vehicle) LEFT JOIN drivers d ON d.vehicle = v.vehicle LEFT JOIN trips t ON t.driver_id = d.id AND t.zone_id = z.id AND t.status = 'completed' GROUP BY z.zone, v.vehicle;"
    explain: |
      The CROSS JOIN guarantees **every cell exists** (13 × 4 = 52 rows). LEFT JOINs then fill in data where there is some; `count(t.id)` gives 0 for the rest, like HITEC City, where nobody has ridden yet.
keyidea:
  - "`A CROSS JOIN B` = **every row of A paired with every row of B** (rows = |A| × |B|). No ON clause."
  - "Use it to build a **complete grid** (every day × every store), then LEFT JOIN real data onto it so empty cells show 0."
  - "`(VALUES (…), (…)) AS t(col)` makes a small inline table."
  - "A **self-join** is a table joined to itself under two aliases. `a.x < b.x` gives each pair once."
reasoning:
  - kind: fast
    prompt: |
      A ZipRide report takes ages and shows absurd totals. The FROM clause is `FROM trips, ratings` with no join condition. What happened?
    sql: SELECT count(*) FROM trips, ratings;
    choices:
      - text: "A comma join with no condition is a **CROSS JOIN**: every trip paired with every rating, about 7.75 million rows."
        correct: true
        why: |
          Rows = trips × ratings. Add the relationship: `JOIN ratings r ON r.trip_id = t.id`.
      - text: The ratings table needs an index.
        why: No index helps when the query asks for every combination.
      - text: Commas in FROM are not allowed.
        why: They are allowed, which is why the mistake is silent.
    takeaway: |
      Suddenly huge, slow results? Look for a **missing join condition**.
video:
  why:
    - show: "The hole in the chart"
      say: "You make a chart of trips for every zone and every type of vehicle. And there's a gap. Nobody took a sedan in one zone, so there's no bar at all. Not a zero. Just nothing, and your reader wonders if the chart is broken."
    - show: "You can't count what isn't there"
      say: "Group by can only build a pile if there's at least one row to put in it. No trips, no pile. So first we need a list of every combination that could exist, whether or not anything happened there."
  how:
    - show: "Every shirt with every pair of trousers"
      say: "And that's a cross join. Think of three shirts and four pairs of trousers. How many outfits? Twelve. Every one with every other. Make that full list first, then left join the real trips onto it, and the empty ones show up as zero."
      code: |
        FROM surge_zones z
        CROSS JOIN (VALUES ('bike'), ('auto'), ('sedan')) v(vehicle)
    - show: "When it happens by accident"
      say: "Now, multiplication gets out of hand fast. Four thousand trips crossed with two thousand ratings is roughly eight million rows. And you can do that by accident, just by forgetting the on condition. If a query suddenly takes forever, that's the first thing to check."
  recap:
    - show: "Zero is information"
      say: "So remember why we did this. A zero on a chart tells a story. A missing bar just confuses people."
---
## Why

The ops dashboard shows trips per zone **per vehicle type**. But `GROUP BY` only produces rows for combinations that **exist**, so if nobody took a sedan in HITEC City, that cell simply isn't there, and the chart has a hole instead of a 0. To show every cell, we first need a list of **every possible combination**.

## What

`CROSS JOIN` pairs **every** row on the left with **every** row on the right. No matching condition.

```viz
type: join
kind: cross
left: {name: zones, cols: [zone], rows: [[Koramangala], [Bandra]]}
right: {name: vehicles, cols: [vehicle], rows: [[bike], [auto]]}
```

2 × 2 = 4 rows. 13 zones × 4 vehicles = 52.

A table can also be joined to **itself**, a *self-join*, by giving it two aliases (`surge_zones a`, `surge_zones b`). It's just two copies of the same rows.

## How

```sql
SELECT z.zone, v.vehicle
FROM surge_zones z
CROSS JOIN (VALUES ('bike'), ('auto')) AS v(vehicle);
```

Then turn the grid into a report by LEFT JOINing the facts onto it and counting a right-side column.

## Gotcha

CROSS JOIN multiplies. `trips CROSS JOIN ratings` is 4,000 × ~1,900 ≈ **7.6 million** rows. Forgetting the `ON` clause in an old-style comma join (`FROM trips, ratings`) does exactly this by accident. If a query is suddenly slow and the numbers are huge, look for a missing join condition.
