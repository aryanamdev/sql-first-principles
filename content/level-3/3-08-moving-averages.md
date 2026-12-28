---
level: 3
title: "Window frames: moving averages"
dataset: logs
example: |
  -- Welcome to the API logs. Daily traffic with a 3-day trailing average.
  WITH daily AS (
    SELECT ts::date AS day, count(*) AS requests
    FROM requests
    GROUP BY 1
  )
  SELECT day, requests,
         round(avg(requests) OVER (ORDER BY day ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 1) AS ma3
  FROM daily
  ORDER BY day;
predict:
  question: "The frame is the previous row and the current row. For the last row (60), what's the average?"
  sql: |
    SELECT avg(x) OVER (ORDER BY x ROWS BETWEEN 1 PRECEDING AND CURRENT ROW)
    FROM (VALUES (10), (20), (60)) AS v(x)
    ORDER BY x DESC
    LIMIT 1;
  kind: value
exercises:
  - prompt: |
      SRE wants **daily request counts** with a **7-day trailing moving average** (the day and the 6 before it), rounded to 1 decimal. Columns: day (date), requests, ma7. Oldest first.
    solution: |
      WITH daily AS (
        SELECT ts::date AS day, count(*) AS requests
        FROM requests GROUP BY 1
      )
      SELECT day, requests,
             round(avg(requests) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW), 1)
      FROM daily
      ORDER BY day;
    ordered: true
    hints:
      - "Count per day first (ts::date), then a window over those daily rows."
      - "The frame: ROWS BETWEEN 6 PRECEDING AND CURRENT ROW."
      - "… round(avg(requests) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW), 1) FROM daily ORDER BY day;"
    explain: |
      The frame clause decides **which rows** the average uses. The first 6 days have fewer than 7 rows available, so they average what exists. Notice how the moving average smooths out 10 March, the maintenance day.
  - prompt: |
      The checkout team wants the **daily average latency** of `'/api/checkout'` (exact spelling) with a **centred 3-day average** (previous day, the day, next day), both rounded to 1 decimal. Columns: day, avg_latency, smoothed. Oldest first.
    solution: |
      WITH daily AS (
        SELECT ts::date AS day, avg(latency_ms) AS lat
        FROM requests WHERE endpoint = '/api/checkout'
        GROUP BY 1
      )
      SELECT day, round(lat, 1),
             round(avg(lat) OVER (ORDER BY day ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING), 1)
      FROM daily
      ORDER BY day;
    ordered: true
    hints:
      - "Daily average first, then smooth it with a window."
      - "Centred means the frame reaches one row back and one row forward."
      - "… avg(lat) OVER (ORDER BY day ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING) …"
    explain: |
      `FOLLOWING` lets the frame look ahead. Centred averages are good for **looking back** at history (the incident on 8 March bleeds into the 7th and 9th); trailing averages are what a live dashboard can actually compute.
  - prompt: |
      Incident review: for **8 March**, the number of **5xx responses per hour** and a **rolling 3-hour total** (the hour and the 2 before it). Only hours that had traffic. Columns: hour (timestamp), errors, rolling. Oldest first.
    solution: |
      WITH hourly AS (
        SELECT date_trunc('hour', ts) AS hour,
               count(CASE WHEN status >= 500 THEN 1 END) AS errors
        FROM requests
        WHERE ts >= '2024-03-08' AND ts < '2024-03-09'
        GROUP BY 1
      )
      SELECT hour, errors,
             sum(errors) OVER (ORDER BY hour ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)
      FROM hourly
      ORDER BY hour;
    ordered: true
    hints:
      - "Group by date_trunc('hour', ts) and count only the 5xx rows (conditional count)."
      - "Rolling total: sum(…) OVER (ORDER BY hour ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)."
      - "WITH hourly AS (SELECT date_trunc('hour', ts) AS hour, count(CASE WHEN status >= 500 THEN 1 END) AS errors FROM requests WHERE ts >= '2024-03-08' AND ts < '2024-03-09' GROUP BY 1) SELECT hour, errors, sum(errors) OVER (ORDER BY hour ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) FROM hourly ORDER BY hour;"
    explain: |
      Any aggregate works with a frame: avg for smoothing, sum for rolling totals, max for "worst in the last N".
keyidea:
  - "A **frame** chooses which rows around the current one the window uses: `ROWS BETWEEN <start> AND <end>`."
  - "Bounds: `UNBOUNDED PRECEDING`, `n PRECEDING`, `CURRENT ROW`, `n FOLLOWING`, `UNBOUNDED FOLLOWING`."
  - "Trailing N-period average: `avg(x) OVER (ORDER BY t ROWS BETWEEN N-1 PRECEDING AND CURRENT ROW)`."
  - "`ROWS` counts **rows**, not days. If a day is missing, \"6 preceding\" reaches further back in time. Fill gaps first."
reasoning:
  - kind: concept
    prompt: |
      A 7-day moving average uses `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` over one row per day. A few days have **no row** (no traffic). What does each average now cover?
    choices:
      - text: "The last 7 **rows**, which can stretch over more than 7 calendar days. Use `RANGE BETWEEN interval '6 days' PRECEDING AND CURRENT ROW`, or fill the missing days first."
        correct: true
        why: |
          ROWS counts rows; RANGE measures distance in the ORDER BY value. For calendar windows over gappy data, RANGE (or a filled calendar) matches the meaning.
      - text: Exactly 7 days; that's what 6 PRECEDING means.
        why: 6 preceding **rows**. With gaps, those rows reach further back.
      - text: Postgres averages missing days as zero.
        why: Missing rows don't exist to be averaged.
    takeaway: |
      **ROWS** = count of rows. **RANGE** = distance in value (time). Pick the one that matches the question.
video:
  why:
    - show: "Too jumpy to read"
      say: "Think of your favourite batter. Four runs, then ninety, then twelve, then sixty. Is she in form? You can't tell from any one match. But look at the average of her last few matches, and suddenly you can."
  how:
    - show: "Only the last few rows"
      say: "A running total looks at everything before it. Here we want a shorter memory. Just this row, and the six before it. As we move down, the window moves with us. The newest day comes in, the oldest falls out."
      code: |
        avg(requests) OVER (
          ORDER BY day
          ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)
    - show: "Why seven?"
      say: "And why is it so often seven? Because then every window has exactly one Sunday in it. Weekends stop looking like disasters."
    - show: "The first few days are shaky"
      say: "Do be careful at the start. On day one, your seven day average is an average of one day. Some people just hide those first six points, and I think that's fair."
    - show: "Rows aren't days"
      say: "And it counts rows, not days. If a day is missing, your seven rows quietly stretch across eight days. Fill the gaps first."
  recap:
    - show: "Smooth it, but keep the original"
      say: "A smoother line is easier to read, but it also hides sudden shocks. So show both. The jumpy line in the background, and the calm one on top."
---
## Why

Daily traffic jumps around: weekends, a maintenance window, a marketing email. SRE wants to see the **trend** without the noise, the classic **moving average**: each day's value averaged with the days just before it. A running total looks at *everything* before; we need a window that looks at *only the last few rows*.

## What

The **frame** is the slice of the partition a window function actually reads, relative to the current row:

```
ROWS BETWEEN 2 PRECEDING AND CURRENT ROW

day 1  ┐
day 2  │← frame for day 3
day 3  ┘   (current)
day 4
```

| Frame | Meaning |
|---|---|
| `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` | running total (from the start) |
| `ROWS BETWEEN 6 PRECEDING AND CURRENT ROW` | last 7 rows |
| `ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING` | centred, 3 rows |

```viz
type: window
order: day
func: "avg:requests"
frame: 2
as: "3-day avg"
table:
  name: daily
  cols: [day, requests]
  rows: [["03-01", 1450], ["03-02", 1380], ["03-03", 1510], ["03-04", 1490], ["03-05", 1620]]
```

## How

```sql
SELECT day, requests,
       avg(requests) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS ma7
FROM daily;
```

## Gotcha

`ROWS` counts **rows**, not time. If your data skips a day, the 7-row frame covers 8 calendar days. Either fill missing days with zeros first (next lesson), or use `RANGE BETWEEN interval '6 days' PRECEDING AND CURRENT ROW`, which measures by the ORDER BY value instead of by row count.
