---
level: 5
title: "Case study: anomaly detection"
dataset: logs
example: |
  -- Hourly 5xx counts next to the overall average and standard deviation.
  WITH hourly AS (
    SELECT date_trunc('hour', ts) AS hour, count(*) FILTER (WHERE status >= 500) AS errors
    FROM requests GROUP BY 1
  )
  SELECT hour, errors,
         round(avg(errors) OVER (), 2)         AS mean,
         round(stddev_samp(errors) OVER (), 2) AS sd
  FROM hourly
  ORDER BY errors DESC
  LIMIT 10;
predict:
  question: "How many hours (out of the two weeks) had at least one 5xx error?"
  sql: |
    SELECT count(DISTINCT date_trunc('hour', ts)) FROM requests WHERE status >= 500;
  kind: value
exercises:
  - prompt: |
      SRE wants a **z-score** for every hour with traffic: how many standard deviations its 5xx count is from the average hour. Columns: hour, errors, z (2 decimals). In time order.
    solution: |
      WITH hourly AS (
        SELECT date_trunc('hour', ts) AS hour, count(*) FILTER (WHERE status >= 500) AS errors
        FROM requests GROUP BY 1
      )
      SELECT hour, errors,
             round((errors - avg(errors) OVER ()) / stddev_samp(errors) OVER (), 2)
      FROM hourly
      ORDER BY hour;
    ordered: true
    hints:
      - "Hourly error counts first; then the mean and standard deviation over all hours as windows."
      - "z = (value − mean) / standard deviation. avg(errors) OVER () and stddev_samp(errors) OVER ()."
      - "… round((errors - avg(errors) OVER ()) / stddev_samp(errors) OVER (), 2) FROM hourly ORDER BY hour;"
    explain: |
      A z-score puts every hour on one scale: 0 is a normal hour, 3 is "three standard deviations worse than usual", rare by chance.
  - prompt: |
      Now only the **anomalies**: hours with **z > 3**. Columns: hour, errors. In time order.
    solution: |
      WITH hourly AS (
        SELECT date_trunc('hour', ts) AS hour, count(*) FILTER (WHERE status >= 500) AS errors
        FROM requests GROUP BY 1
      ),
      scored AS (
        SELECT hour, errors, (errors - avg(errors) OVER ()) / stddev_samp(errors) OVER () AS z
        FROM hourly
      )
      SELECT hour, errors FROM scored WHERE z > 3 ORDER BY hour;
    ordered: true
    hints:
      - "You can't filter a window function in WHERE of the same query."
      - "Compute z in a CTE, filter in the outer query."
      - "… scored AS (SELECT hour, errors, (errors - avg(errors) OVER ()) / stddev_samp(errors) OVER () AS z FROM hourly) SELECT hour, errors FROM scored WHERE z > 3 ORDER BY hour;"
    explain: |
      The detector finds the 8 March incident without being told when it happened. Note the outage itself inflates the mean and SD; robust detectors use a baseline that excludes the window being tested, or the median.
  - prompt: |
      Latency, not just errors: for **8 March**, the **95th percentile latency per hour** (rounded to whole ms). Columns: hour, p95. In time order.
    solution: |
      SELECT date_trunc('hour', ts),
             round((percentile_cont(0.95) WITHIN GROUP (ORDER BY latency_ms))::numeric)
      FROM requests
      WHERE ts >= '2024-03-08' AND ts < '2024-03-09'
      GROUP BY 1
      ORDER BY 1;
    ordered: true
    hints:
      - "Averages hide the slow tail. The 95th percentile: 95% of requests were faster than this."
      - "percentile_cont(0.95) WITHIN GROUP (ORDER BY latency_ms) is an aggregate, so it works with GROUP BY."
      - "SELECT date_trunc('hour', ts), round((percentile_cont(0.95) WITHIN GROUP (ORDER BY latency_ms))::numeric) FROM requests WHERE ts >= '2024-03-08' AND ts < '2024-03-09' GROUP BY 1 ORDER BY 1;"
    explain: |
      p95 jumps during 14:00–15:30 while the median barely moves: most requests were fine, the checkout tail was terrible. That's why SLOs are written in percentiles.
keyidea:
  - "**z-score** = (value − mean) / standard deviation. |z| > 3 is a common anomaly threshold."
  - "Compute mean and SD with window aggregates (`avg(x) OVER ()`, `stddev_samp(x) OVER ()`), filter in an outer query."
  - "For latency, use **percentiles** (`percentile_cont(0.95) WITHIN GROUP (ORDER BY …)`), not averages."
  - "Seasonality matters: compare an hour with the same hour on other days (`PARTITION BY extract(hour FROM …)`) when traffic has a daily rhythm."
reasoning:
  - kind: bug
    prompt: |
      A z-score alert flags hours more than 3 standard deviations from the mean. During a big outage, it **fails to flag** the outage hours. Why?
    choices:
      - text: "The outage hours are **in the baseline**: they drag the mean and blow up the standard deviation, so nothing looks extreme. And hours with zero requests have no row at all."
        correct: true
        why: |
          Compute the baseline from normal history (e.g. the previous days, or a median-based measure) and fill zero hours with generate_series.
      - text: 3 is too strict; use 1.
        why: That floods you with false alarms and doesn't fix the polluted baseline.
      - text: stddev doesn't work on counts.
        why: It works on any numbers.
    takeaway: |
      Keep anomalies **out of their own baseline**, and remember missing rows are zeros you have to create.
video:
  why:
    - show: "Is that a lot?"
      say: "It's three in the morning, and there were forty errors in the last hour. Should you wake somebody up? You can't say, can you? You'd need to know what's normal at three in the morning."
    - show: "Three hundred numbers before breakfast"
      say: "Nobody can look at hundreds of numbers every day and spot the odd one. We get bored. We miss things. So let's teach the database what normal looks like, and have it tap us on the shoulder."
  how:
    - show: "How far from usual?"
      say: "We need two things. The usual level, that's the average. And how much it normally wobbles, that's the standard deviation. Then for each hour, ask: how many wobbles away from usual is this?"
      code: |
        (errors - avg(errors) OVER ()) / stddev(errors) OVER ()
    - show: "Three wobbles is worth a look"
      say: "One wobble away, that's just Tuesday. Three wobbles away, somebody should look at it. That number has a proper name, a z score, but it's really just asking, how weird is this?"
    - show: "Total silence isn't in the data"
      say: "But remember the hours that had no rows? If the site is completely down, there are no errors at all. And your clever detector sees nothing wrong. So fill in the empty hours first."
  recap:
    - show: "An alarm people trust"
      say: "And be stingy with alarms. If it cries wolf every night, people will mute it, and then it isn't an alarm at all. It's just noise."
---
## Why

Nobody can eyeball 336 hourly numbers every morning. SRE wants the database to point at the **unusual** hours by itself: "this hour's errors are far outside normal". That's anomaly detection, and the simplest robust version is just statistics you already know how to compute with window functions.

## What

For each hour, compare its value with the distribution of all hours:

| hour | errors | mean | sd | z = (errors − mean) / sd |
|---|---|---|---|---|
| 08 Mar 12:00 | 0 | 0.65 | 4.23 | −0.2 (normal) |
| 08 Mar 14:00 | 68 | 0.65 | 4.23 | **15.9** (anomaly) |

For latency, the average lies: one 8-second request among 99 fast ones barely moves it. **Percentiles** describe the slow tail directly: p95 = the latency 95% of requests beat.


```viz
type: window
order: hour
func: "avg:errors"
frame: all
as: "mean errors per hour"
table:
  name: hourly
  cols: [hour, errors]
  rows: [["12:00", 0], ["13:00", 1], ["14:00", 68], ["15:00", 36], ["16:00", 1]]
```

## How

```sql
WITH hourly AS (
  SELECT date_trunc('hour', ts) AS hour, count(*) FILTER (WHERE status >= 500) AS errors
  FROM requests GROUP BY 1
),
scored AS (
  SELECT hour, errors, (errors - avg(errors) OVER ()) / stddev_samp(errors) OVER () AS z
  FROM hourly
)
SELECT * FROM scored WHERE z > 3;
```

## Gotcha

**Hours with zero traffic don't exist** in a GROUP BY, so they're missing from the mean and SD, and a total outage (no requests at all, like the 10 March maintenance window) is invisible to an error-count detector. Fill the time grid with generate_series first, and alert on **missing** traffic too.
