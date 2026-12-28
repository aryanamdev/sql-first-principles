---
level: 3
title: "Capstone: the 8 March incident postmortem"
dataset: logs
capstone: true
example: |
  -- Explore first. Notice the messy endpoint spellings.
  SELECT endpoint, count(*) FROM requests GROUP BY 1 ORDER BY 1;
exercises:
  - prompt: |
      **SRE lead:** *"Per endpoint (clean it up: lower case, no trailing slash), give me request count, 5xx error rate as a percentage (2 decimals) and average latency (1 decimal). Busiest first."* Columns: endpoint, requests, error_pct, avg_latency.
    solution: |
      WITH clean AS (
        SELECT rtrim(lower(endpoint), '/') AS endpoint, status, latency_ms FROM requests
      )
      SELECT endpoint, count(*) AS requests,
             round(100.0 * count(*) FILTER (WHERE status >= 500) / count(*), 2),
             round(avg(latency_ms), 1)
      FROM clean
      GROUP BY endpoint
      ORDER BY requests DESC;
    ordered: true
    explain: |
      - Clean in a CTE, so every later step uses the fixed endpoint.
      - FILTER for the error count; `100.0` for decimal division.
  - prompt: |
      **Incident commander:** *"On 8 March, which hours had a 5xx rate above 5%? Hour, requests, errors, rate (1 decimal). In time order."*
    solution: |
      WITH hourly AS (
        SELECT date_trunc('hour', ts) AS hour, count(*) AS requests,
               count(*) FILTER (WHERE status >= 500) AS errors
        FROM requests
        WHERE ts >= '2024-03-08' AND ts < '2024-03-09'
        GROUP BY 1
      )
      SELECT hour, requests, errors, round(100.0 * errors / requests, 1)
      FROM hourly
      WHERE 100.0 * errors / requests > 5
      ORDER BY hour;
    ordered: true
    explain: |
      - Bucket by hour, count everything and the errors (pivot-style FILTER).
      - Filter on the computed rate in the outer query (or HAVING).
  - prompt: |
      **Capacity planning:** *"Requests per day and the change from the previous day. In date order; the first day's change is NULL."* Columns: day (date), requests, change.
    solution: |
      WITH daily AS (
        SELECT ts::date AS day, count(*) AS requests FROM requests GROUP BY 1
      )
      SELECT day, requests, requests - lag(requests) OVER (ORDER BY day)
      FROM daily
      ORDER BY day;
    ordered: true
    explain: |
      - Daily buckets, then `lag()` for the previous day. Every day has traffic here, so "previous row" really is "previous day".
  - prompt: |
      **Performance team:** *"For 8 March, the 3 slowest requests per (clean) endpoint, ties by request id. Endpoint, request id, latency."*
    solution: |
      WITH ranked AS (
        SELECT rtrim(lower(endpoint), '/') AS endpoint, id, latency_ms,
               row_number() OVER (PARTITION BY rtrim(lower(endpoint), '/') ORDER BY latency_ms DESC, id) AS n
        FROM requests
        WHERE ts >= '2024-03-08' AND ts < '2024-03-09'
      )
      SELECT endpoint, id, latency_ms FROM ranked WHERE n <= 3;
    explain: |
      - Top-N per group with row_number; the clean endpoint is the partition.
      - The id tie-breaker makes "the 3 slowest" deterministic.
keyidea:
  - "Clean messy keys once, in the first CTE, and build everything on top of it."
  - "Time series recipe: bucket (date_trunc / date_bin) → aggregate → window (lag, frames) → filter outside."
  - "Top-N per group = row_number in a CTE + `WHERE n <= N`."
  - "Name every step. A postmortem query is read by many people later."
reasoning:
  - kind: bug
    prompt: |
      The SRE lead wants stats **per endpoint**. Grouping by the raw column gives 23 endpoints, but the API has 7. What should you do before grouping?
    sql: SELECT endpoint, count(*) FROM requests GROUP BY 1;
    rows: 23
    choices:
      - text: "**Normalise the key** (`rtrim(lower(endpoint), '/')`) and group by the cleaned value."
        correct: true
        sql: SELECT rtrim(lower(endpoint), '/') AS endpoint, count(*) FROM requests GROUP BY 1;
        rows: 7
        why: |
          '/Orders', '/orders' and '/orders/' are the same endpoint. Grouping by raw text splits one endpoint's stats into slivers, making each look healthier or worse than it is.
      - text: Use DISTINCT endpoint.
        why: DISTINCT still treats the spellings as different.
      - text: Nothing; 23 is the true number.
        why: Look at the list; the duplicates differ only in case and trailing slashes.
    takeaway: |
      **Explore the grouping key first.** Dirty keys silently split groups.
video:
  why:
    - show: "What happened on the eighth of March?"
      say: "On the eighth of March, checkout broke for about ninety minutes. Customers kept pressing pay, again and again, which only made it worse. Now it's the morning after, and you're writing the part of the report with the numbers."
  how:
    - show: "No blame, just facts"
      say: "A good incident report isn't about whose fault it was. It's about what happened, when, and how big it was. So be calm, be exact, and say what you don't know."
    - show: "One step at a time"
      say: "You'll want named steps here. Clean the data first. Then bucket it by time. Then compare. If you try to do it all in one go, you'll lose track of which part is wrong."
    - show: "The usual suspects"
      say: "And check for old friends. The same page written four different ways. A percentage that came out as zero because of whole numbers. A top three where two were tied."
  recap:
    - show: "Someone will act on this"
      say: "People will decide what to fix because of your numbers. So check them against something simple. If your total for the day doesn't match a plain count, keep digging."
---
## The scenario

On 8 March the payments provider timed out and checkout broke for about 90 minutes. Customers kept pressing "Pay" and made it worse. You're writing the data section of the postmortem. Four people need numbers. No hints: everything you need is in Level 3.


```viz
type: pipeline
title: "how to approach each request"
cols: [stage, what you do]
intro: "The 8 March incident postmortem: no hints, so use the same four moves on every request."
steps:
  - ["Clean first", "Fix messy keys (lower, rtrim) once, in the first CTE"]
  - ["Bucket", "date_trunc / date_bin, then aggregate per bucket"]
  - ["Window or group?", "Detail plus context means a window; one row per bucket means GROUP BY"]
  - ["Filter last", "Conditions on windows or rates go in the outer query"]
```

## How to approach each request

1. **Clean first**: endpoints are logged in several spellings. Fix that in a CTE and never touch the raw column again.
2. **Bucket**: what's one output row? An endpoint, an hour, a day?
3. **Window or group?** Need detail rows plus context → window. Need one row per bucket → GROUP BY.
4. **Filter last**: conditions on window results or computed rates go in the outer query.

## Gotcha

The traps: messy keys that split one endpoint into four rows, integer division in rates, filtering a window in WHERE, and top-N without a tie-breaker. Check your row counts against a quick sanity query before you trust the chart.
