---
level: 2
title: "HAVING: filtering the buckets"
dataset: rides
example: |
  -- Welcome to ZipRide. Open Schema to see riders, drivers, trips, ratings, surge_zones.
  SELECT driver_id, count(*) AS completed
  FROM trips
  WHERE status = 'completed'
  GROUP BY driver_id
  HAVING count(*) >= 60
  ORDER BY completed DESC;
predict:
  question: "Will this run? It filters on `count(*)` in WHERE."
  sql: |
    SELECT driver_id, count(*) FROM trips WHERE count(*) > 50 GROUP BY driver_id;
  kind: error
exercises:
  - prompt: |
      The rider-loyalty team wants **heavy users**: riders who **requested more than 18 trips** (any status). Show `rider_id` and their trip count.
    solution: |
      SELECT rider_id, count(*)
      FROM trips
      GROUP BY rider_id
      HAVING count(*) > 18;
    hints:
      - "Bucket by rider, count each bucket, then keep only some buckets."
      - "Filtering on an aggregate = HAVING, after GROUP BY."
      - "SELECT rider_id, count(*) FROM trips GROUP BY rider_id HAVING count(*) > 18;"
    explain: |
      `GROUP BY rider_id` makes one bucket per rider. `HAVING count(*) > 18` then throws away the small buckets. You can't do this in WHERE: the count doesn't exist yet when WHERE runs.
  - prompt: |
      Pricing wants zones where **completed** trips have an **average fare above ₹250**. Show `zone_id` and the average fare rounded to 2 decimals.
    solution: |
      SELECT zone_id, round(avg(fare), 2)
      FROM trips
      WHERE status = 'completed'
      GROUP BY zone_id
      HAVING avg(fare) > 250;
    hints:
      - "Two filters: one on rows (status), one on buckets (average)."
      - "Row filter → WHERE. Bucket filter → HAVING."
      - "… WHERE status = 'completed' GROUP BY zone_id HAVING avg(fare) > 250;"
    explain: |
      `WHERE` keeps only completed trips (row-level fact). `HAVING` keeps only zones whose **average** is high (bucket-level fact). Each filter goes where its information exists.
  - prompt: |
      Ops is worried about flaky drivers: drivers with **at least 8 trips cancelled by the driver**. Show `driver_id` and that cancellation count, **most cancellations first, then by driver_id**.
    solution: |
      SELECT driver_id, count(*)
      FROM trips
      WHERE status = 'cancelled_by_driver'
      GROUP BY driver_id
      HAVING count(*) >= 8
      ORDER BY count(*) DESC, driver_id;
    ordered: true
    hints:
      - "Only rows with status 'cancelled_by_driver' matter."
      - "WHERE for the status, HAVING for the threshold, ORDER BY with a tie-breaker."
      - "… WHERE status = 'cancelled_by_driver' GROUP BY driver_id HAVING count(*) >= 8 ORDER BY count(*) DESC, driver_id;"
    explain: |
      Full pipeline: FROM → **WHERE** (only driver cancellations) → **GROUP BY** driver → **HAVING** (≥ 8) → SELECT → **ORDER BY**.
keyidea:
  - "**WHERE filters rows** before grouping. **HAVING filters buckets** after grouping."
  - "HAVING can use aggregates (`count(*) > 18`); WHERE can't, because aggregates don't exist yet."
  - "Order: FROM → WHERE → GROUP BY → **HAVING** → SELECT → ORDER BY → LIMIT."
  - "If a condition is about a single row, put it in WHERE: it shrinks the work early."
reasoning:
  - kind: better
    prompt: |
      Ops wants drivers with **at least 60 completed trips**. Three colleagues wrote three queries. Which is best?
    choices:
      - text: "`WHERE status = 'completed' GROUP BY driver_id HAVING count(*) >= 60`"
        sql: "SELECT driver_id FROM trips WHERE status = 'completed' GROUP BY driver_id HAVING count(*) >= 60;"
        rows: 4
        correct: true
        why: |
          Row condition in WHERE (it throws cancelled trips away **before** grouping, so less work), bucket condition in HAVING. Correct and efficient.
      - text: "`GROUP BY driver_id HAVING count(*) >= 60`"
        sql: "SELECT driver_id FROM trips GROUP BY driver_id HAVING count(*) >= 60;"
        rows: 42
        why: "Wrong answer: it counts **all** trips, including cancellations. Run both: very different numbers."
      - text: "`GROUP BY driver_id, status HAVING status = 'completed' AND count(*) >= 60`"
        sql: "SELECT driver_id FROM trips GROUP BY driver_id, status HAVING status = 'completed' AND count(*) >= 60;"
        rows: 4
        why: |
          Right answer, wasteful route: it groups **every** trip by driver and status, then throws most buckets away. A filter that's about single rows belongs in WHERE.
    takeaway: |
      Filter rows in **WHERE** (early, cheap), filter buckets in **HAVING** (only for conditions on aggregates).
video:
  why:
    - show: "Only the big piles"
      say: "You've counted the trips for every driver. Now the ops manager says, lovely, but just show me the ones with sixty or more. So you write where count is at least sixty. And you get an error."
    - show: "The doorman came too early"
      say: "Think about when things happen. Where stands at the door, checking rows one at a time as they walk in. At that moment, nobody's been counted yet. You're asking the doorman about something that doesn't exist."
  how:
    - show: "A second check, at the exit"
      say: "So there's a second check, after the piles are made. It's called having. It looks at each finished pile, and decides whether that pile stays."
      code: |
        GROUP BY driver_id
        HAVING count(*) >= 60
    - show: "Throw out early what you can"
      say: "You'll sometimes see people put everything in having. It can work, but it's wasteful. It's like cooking food for guests you already knew weren't coming. If a rule is about a single row, check it in where, before the work."
  recap:
    - show: "Rows, then piles"
      say: "Where is for rows. Having is for piles. If your condition has a count or a sum in it, it belongs in having."
---
## Why

New dataset: **ZipRide**, a ride-hailing app (open **Schema**). The ops manager asks: *"Which drivers completed 60+ trips?"* `GROUP BY driver_id` gives every driver's count, but she only wants **some buckets**. `WHERE count(*) >= 60` sounds right… and fails. Why?

## What

Recall the execution order:

`FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT`

```viz
type: groupby
by: driver_id
agg: count
having: {label: "count(*) >= 3", keep: [1, 2]}
table:
  name: trips
  cols: [id, driver_id]
  rows: [[50, 1], [51, 2], [52, 1], [53, 3], [54, 1], [55, 2], [56, 1], [57, 2], [58, 2]]
```

`WHERE` runs **before** the buckets exist, so it can only see individual rows. `count(*)` is only known **after** grouping. So SQL has a second filter that runs after grouping: **HAVING**.

> **Mental model:** WHERE is a bouncer checking each person at the door. HAVING is a judge looking at each finished team.

## How

```sql
SELECT driver_id, count(*)
FROM trips
WHERE status = 'completed'      -- row filter
GROUP BY driver_id
HAVING count(*) >= 60;          -- bucket filter
```

## Gotcha

You *can* write row conditions in HAVING if the column is grouped (`HAVING driver_id < 10`), but it's wasteful: every row gets grouped first, then whole buckets are thrown away. Put row conditions in **WHERE**, aggregate conditions in **HAVING**.
