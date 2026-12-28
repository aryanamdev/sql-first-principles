---
level: 1
title: Working with dates and times
example: |
  SELECT id,
         ordered_at,
         ordered_at::date                       AS utc_day,
         date_trunc('month', ordered_at)        AS month,
         extract(dow FROM ordered_at)           AS weekday,
         ordered_at AT TIME ZONE 'Asia/Kolkata' AS india_time
  FROM orders
  LIMIT 10;
predict:
  question: "2024 is a leap year. Add one month to 31 January. What date do you get? (format `YYYY-MM-DD`)"
  sql: |
    SELECT (date '2024-01-31' + interval '1 month')::date;
  kind: value
exercises:
  - prompt: |
      Ops is investigating 15 August 2024 (UTC). Show **id and ordered_at** for orders placed **on that UTC date**.
    solution: |
      SELECT id, ordered_at FROM orders WHERE ordered_at::date = '2024-08-15';
    hints:
      - "ordered_at has a time; you want just its calendar day."
      - "Cast a timestamp to a date with ::date."
      - "WHERE ordered_at::date = '2024-08-15'"
    explain: |
      `::date` throws away the time of day, so any moment on 15 Aug (in the session's time zone, UTC here) matches. The half-open range from the IN/BETWEEN lesson works too, and is faster on big indexed tables.
  - prompt: |
      Finance wants the **month** each of the **first 10 orders** (id 1–10) belongs to. Show **id** and the month as the **first moment of the month**, using `date_trunc`.
    solution: |
      SELECT id, date_trunc('month', ordered_at) FROM orders WHERE id <= 10;
    hints:
      - "date_trunc('unit', ts) rounds a timestamp down to the start of that unit."
      - "The unit is 'month'. Filter id <= 10."
      - "SELECT id, date_trunc('month', ordered_at) AS month FROM orders WHERE id <= 10;"
    explain: |
      `date_trunc('month', '2024-03-17 14:05')` → `2024-03-01 00:00`. Every order in March gets the same value, perfect for grouping by month in Level 2.
  - prompt: |
      ShopKart is an Indian store, and India is **UTC+5:30**. Marketing wants the orders placed on **15 August 2024 in India time** (Independence Day sale). Show **id**.
    solution: |
      SELECT id FROM orders WHERE (ordered_at AT TIME ZONE 'Asia/Kolkata')::date = '2024-08-15';
    hints:
      - "Convert to India's clock before taking the date."
      - "ordered_at AT TIME ZONE 'Asia/Kolkata' gives India wall-clock time."
      - "WHERE (ordered_at AT TIME ZONE 'Asia/Kolkata')::date = '2024-08-15'"
    explain: |
      An order at `2024-08-14 20:00 UTC` was placed at `2024-08-15 01:30` in India: it belongs to the sale. Compare the row count with exercise 1: the *same* calendar date gives a *different* set of orders depending on whose clock you use.
keyidea:
  - "`date` = a calendar day; `timestamptz` = an exact moment, stored in UTC."
  - "`::date` drops the time; `date_trunc('month', ts)` rounds down to the start of a unit."
  - "`extract(part FROM ts)` pulls out year/month/day/hour/dow; `ts + interval '7 days'` does date maths."
  - "\"Which day?\" depends on **whose clock**: use `AT TIME ZONE 'Asia/Kolkata'` before cutting to a date."
reasoning:
  - kind: bug
    prompt: |
      An Independence Day sale ran on **15 August, India time**. Counting `WHERE ordered_at::date = '2024-08-15'` gives 4 orders, but the India team counts 3. Who's right?
    choices:
      - text: "The India team. `::date` uses the session's time zone (UTC), and India is 5½ hours ahead, so some orders fall on a different calendar day in India than in UTC."
        correct: true
        sql: SELECT count(*) FROM orders WHERE (ordered_at AT TIME ZONE 'Asia/Kolkata')::date = '2024-08-15';
        why: |
          A timestamp is one moment; which **date** it falls on depends on the clock you read it with. Convert to the business's time zone first.
      - text: The 4, because databases always store dates correctly.
        why: The moment is stored correctly; the question is which calendar day you assign it to.
      - text: Neither; dates can't be compared.
        why: They can; the issue is the time zone of the comparison.
    takeaway: |
      "Which day?" depends on **whose clock**. Convert timestamps with `AT TIME ZONE` before taking the date.
video:
  why:
    - show: "When does your day end?"
      say: "Quick puzzle. A customer in Pune places an order at five in the morning on the first of April. The server's clock runs on universal time, where it's still the evening of the thirty first of March. So is that a March order, or an April order?"
    - show: "Your finance team has an opinion"
      say: "The database will happily say March. Your finance team will say April. And month end numbers that don't match are nobody's idea of fun."
  how:
    - show: "Chop time into buckets"
      say: "Let's start with the easy part. Date trunc takes a timestamp and chops it down. To the day, the week, the month. That's how you get orders per month from exact times."
      code: |
        date_trunc('month', ordered_at)
    - show: "Convert first, then chop"
      say: "But chop at the right place. First convert the time to India's clock, and only then cut it into days. If you cut first, you've already lost the information you needed."
      code: |
        (ordered_at AT TIME ZONE 'Asia/Kolkata')::date
  recap:
    - show: "Whose day is it?"
      say: "So whenever someone says today, or this month, quietly ask yourself: on whose clock? It's a tiny question, and it explains a surprising number of arguments between dashboards."
---
## Why

Almost every business question has time in it: *orders this month*, *revenue by week*, *signups since Diwali*. And time is tricky. An order at **11:30 PM UTC on 31 March** happened at **5:00 AM on 1 April in India**. Which month's report does it belong to? Get this wrong and month-end numbers don't match finance's.

## What

Two types matter:

- **`date`**: a calendar day, no time: `2024-03-15`.
- **`timestamptz`**: an exact **moment**. Postgres stores it in UTC and shows it in the session's time zone (UTC in this app).

Tools:

| Tool | Does | Example → result |
|---|---|---|
| `ts::date` | drop the time | `2024-03-17 14:05` → `2024-03-17` |
| `date_trunc('month', ts)` | round down to unit start | → `2024-03-01 00:00` |
| `extract(month FROM ts)` | pull out one part | → `3` |
| `ts + interval '7 days'` | date arithmetic | one week later |
| `ts AT TIME ZONE 'Asia/Kolkata'` | wall-clock time in India | `+5:30` |

> **Mental model:** a `timestamptz` is a single point on a global timeline. "Which date is it?" isn't a property of the point: it depends on **which clock on the wall** you read it from.


```viz
type: steps
steps:
  - caption: "Postgres stores ordered_at as one exact moment, shown here in UTC."
    say: "Postgres remembers one exact moment, and here it's shown in universal time."
    tables: [{name: orders, cols: [id, ordered_at (UTC)], rows: [[1, "2024-08-14 08:15"], [2, "2024-08-14 20:00"], [3, "2024-08-15 03:40"]]}]
  - caption: "Which date is it? Depends on the clock. At 20:00 UTC it is already 15 August in India (UTC+5:30)."
    say: "But look at the clock in India. It's already gone past midnight. Same moment, different date."
    tables: [{name: orders, cols: [id, "date in UTC", "date in India"], rows: [[1, "2024-08-14", "2024-08-14"], [2, "2024-08-14", "2024-08-15"], [3, "2024-08-15", "2024-08-15"]], highlight: [1]}]
```

## How

Run the example: same order, different views of the same moment.

## Gotcha

1. **Time zones change dates.** Always decide whose "day" a report means (usually the business's local time) and convert **before** `::date` or `date_trunc`.
2. **`now()` is today, but the data is 2024.** `WHERE ordered_at > now() - interval '7 days'` returns nothing here. Real dashboards use `now()`; practice queries use fixed dates.
3. **Month arithmetic clamps:** 31 Jan + 1 month = 29 Feb (2024), not 2 March.
