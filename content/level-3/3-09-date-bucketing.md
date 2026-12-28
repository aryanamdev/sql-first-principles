---
level: 3
title: "Date bucketing and filling gaps"
dataset: logs
example: |
  SELECT date_trunc('hour', ts) AS hour, count(*) AS requests
  FROM requests
  WHERE ts >= '2024-03-10' AND ts < '2024-03-11'
  GROUP BY 1
  ORDER BY 1;
predict:
  question: "10 March had a 3-hour maintenance window with zero traffic. How many hourly rows does GROUP BY produce for that day?"
  sql: |
    SELECT date_trunc('hour', ts), count(*)
    FROM requests
    WHERE ts >= '2024-03-10' AND ts < '2024-03-11'
    GROUP BY 1;
  kind: rowcount
exercises:
  - prompt: |
      SRE wants requests **per hour on 10 March, with every hour present**: empty hours must show **0**. Columns: hour (timestamp), requests. Oldest first.
    solution: |
      SELECT h.hour, count(r.id)
      FROM generate_series(timestamptz '2024-03-10 00:00', timestamptz '2024-03-10 23:00', interval '1 hour') AS h(hour)
      LEFT JOIN requests r ON date_trunc('hour', r.ts) = h.hour
      GROUP BY h.hour
      ORDER BY h.hour;
    ordered: true
    hints:
      - "GROUP BY can't invent hours that have no rows. Build the list of hours yourself."
      - "generate_series(start, end, interval '1 hour') makes one row per hour; LEFT JOIN the requests onto it."
      - "SELECT h.hour, count(r.id) FROM generate_series(timestamptz '2024-03-10 00:00', timestamptz '2024-03-10 23:00', interval '1 hour') AS h(hour) LEFT JOIN requests r ON date_trunc('hour', r.ts) = h.hour GROUP BY h.hour ORDER BY h.hour;"
    explain: |
      The CROSS JOIN grid idea from Level 2, for time: generate the complete calendar, then LEFT JOIN facts onto it. `count(r.id)` gives 0 for the maintenance hours.
  - prompt: |
      Product wants traffic by **day of the week** (ISO: 1 = Monday … 7 = Sunday): weekday number and total requests.
    solution: |
      SELECT extract(isodow FROM ts), count(*)
      FROM requests
      GROUP BY 1;
    hints:
      - "You don't want a timeline here; you want to fold all Mondays together."
      - "extract(isodow FROM ts) gives 1–7."
      - "SELECT extract(isodow FROM ts), count(*) FROM requests GROUP BY 1;"
    explain: |
      `date_trunc` keeps the timeline (this Monday ≠ next Monday). `extract` pulls out one **part**, folding the timeline (all Mondays together). Different questions, different tools.
  - prompt: |
      The incident on 8 March: count `/api/checkout` **504** responses in **15-minute buckets** (only buckets that had any). Columns: bucket start, count. Oldest first.
    solution: |
      SELECT date_bin(interval '15 minutes', ts, timestamptz '2024-03-08'), count(*)
      FROM requests
      WHERE endpoint = '/api/checkout' AND status = 504
      GROUP BY 1
      ORDER BY 1;
    ordered: true
    hints:
      - "date_trunc only knows whole units (minute, hour, day). 15 minutes needs something else."
      - "date_bin(interval '15 minutes', ts, origin) buckets into any width, counted from origin."
      - "SELECT date_bin(interval '15 minutes', ts, timestamptz '2024-03-08'), count(*) FROM requests WHERE endpoint = '/api/checkout' AND status = 504 GROUP BY 1 ORDER BY 1;"
    explain: |
      `date_bin` snaps each timestamp down to the start of its 15-minute bucket. The result shows exactly when the payment provider started and stopped failing.
keyidea:
  - "`date_trunc('hour' | 'day' | 'week' | 'month', ts)` snaps a timestamp to the start of its bucket: a timeline."
  - "`date_bin(interval '15 minutes', ts, origin)` for any bucket width."
  - "`extract(isodow | hour | month FROM ts)` pulls out one part, folding the timeline (all Mondays together)."
  - "GROUP BY can't show empty buckets: `generate_series(start, end, step)` + LEFT JOIN + `count(right.col)`."
reasoning:
  - kind: bug
    prompt: |
      Requests per hour on 10 March, for a chart. This returns **21** rows. A day has 24 hours. What's the problem for the chart?
    sql: |
      SELECT date_trunc('hour', ts) AS hour, count(*)
      FROM requests
      WHERE ts >= '2024-03-10' AND ts < '2024-03-11'
      GROUP BY 1;
    rows: 21
    choices:
      - text: "Three hours had **zero requests**, so they produce no group. The chart draws a line straight across the outage. Generate all 24 hours and LEFT JOIN the counts."
        correct: true
        sql: |
          SELECT h.hour, count(r.id)
          FROM generate_series(timestamptz '2024-03-10', timestamptz '2024-03-10 23:00', interval '1 hour') AS h(hour)
          LEFT JOIN requests r ON date_trunc('hour', r.ts) = h.hour
          GROUP BY h.hour;
        rows: 24
        why: The silence is the most important part of an outage chart. GROUP BY can only report buckets that have rows.
      - text: date_trunc drops hours with errors.
        why: It doesn't look at status at all.
      - text: The WHERE range is off by three hours.
        why: The range covers the whole day; those hours simply had no rows.
    takeaway: |
      GROUP BY **can't show empty buckets**. Build the full timeline with generate_series and LEFT JOIN.
video:
  why:
    - show: "The outage nobody saw"
      say: "A chart shows requests per hour for one day. It looks healthy. Someone happens to count the bars, and there are twenty one. A day has twenty four hours. So where did the other three go?"
    - show: "The worst hours made no rows"
      say: "The site was down. No requests came in, so there were no rows. No rows, no group. No group, no bar. The chart was hiding the most important thing that happened all day."
  how:
    - show: "Make the empty shelves first"
      say: "So flip it around. Don't start from the data. Start from the clock. Build a list of all twenty four hours, like empty shelves, and then put the data on them."
      code: |
        generate_series('2024-03-10 00:00'::timestamp,
                        '2024-03-10 23:00', interval '1 hour')
    - show: "Then left join the data"
      say: "Left join your counts onto that list, and turn the blanks into zeros. Now the three dead hours are right there on the chart, sitting at zero, impossible to miss."
    - show: "Whose midnight?"
      say: "And if it's by day, remember our friend from earlier. A day in India starts at half past six in the evening on a server running universal time. Convert first, then cut."
  recap:
    - show: "Start from time, not from data"
      say: "Whenever you chart something over time, build the timeline first. What's missing is often the whole story."
---
## Why

SRE asks for requests per hour on 10 March. The chart has **21 bars**, not 24: three hours had zero traffic (maintenance), and GROUP BY only creates a row when at least one row exists. A dashboard that silently skips the zero hours makes the outage invisible. We need to **bucket time** and **show the empty buckets**.

## What

**Bucketing** maps each timestamp to its bucket start:

| ts | date_trunc('hour', ts) | date_bin('15 min', ts, …) | extract(isodow FROM ts) |
|---|---|---|---|
| 2024-03-08 14:07:31 | 14:00 | 14:00 | 5 (Friday) |
| 2024-03-08 14:22:05 | 14:00 | 14:15 | 5 |

**Filling gaps**: generate the full list of buckets, then LEFT JOIN the data onto it.

```
generate_series(00:00, 23:00, '1 hour')   → 24 rows, one per hour
LEFT JOIN requests ON date_trunc('hour', ts) = hour
count(r.id)                               → 0 for empty hours
```

```viz
type: steps
steps:
  - caption: "GROUP BY date_trunc('hour', ts) only produces hours that had rows: 01:00 to 03:00 are simply missing."
    say: "Look at the hours on the left. It goes from midnight straight to four in the morning. Those three hours have simply vanished."
    tables: [{name: grouped, cols: [hour, requests], rows: [["00:00", 25], ["04:00", 78], ["05:00", 91]]}]
  - caption: "generate_series builds every hour, then LEFT JOIN attaches the counts. The gap now shows as zeros."
    say: "So we build every hour ourselves, and then attach the counts. And there they are. Three zeros, plain as day."
    tables: [{name: filled, cols: [hour, requests], rows: [["00:00", 25], ["01:00", 0], ["02:00", 0], ["03:00", 0], ["04:00", 78], ["05:00", 91]], highlight: [1, 2, 3]}]
```

## How

```sql
SELECT d.day::date, count(r.id)
FROM generate_series(timestamptz '2024-03-01', timestamptz '2024-03-14', interval '1 day') AS d(day)
LEFT JOIN requests r ON r.ts >= d.day AND r.ts < d.day + interval '1 day'
GROUP BY d.day
ORDER BY d.day;
```

## Gotcha

Buckets depend on the **time zone**. `date_trunc('day', ts)` uses the session time zone (UTC here). For an India dashboard, a "day" starts at 18:30 UTC: bucket on `ts AT TIME ZONE 'Asia/Kolkata'` or the counts per day will be wrong in exactly the hours people care about.
