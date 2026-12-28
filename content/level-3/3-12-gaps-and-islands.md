---
level: 3
title: "Gaps and islands: finding streaks"
dataset: saas
example: |
  -- User 10's login days. On consecutive days, day - row_number stays constant: that's the streak id.
  WITH days AS (
    SELECT DISTINCT occurred_at::date AS d
    FROM events WHERE user_id = 10 AND event_name = 'login'
  )
  SELECT d,
         row_number() OVER (ORDER BY d) AS rn,
         d - row_number() OVER (ORDER BY d)::int AS streak_id
  FROM days
  ORDER BY d
  LIMIT 20;
predict:
  question: "5 Jan minus row 1 and 6 Jan minus row 2. What date does the first row give?"
  sql: |
    SELECT d - row_number() OVER (ORDER BY d)::int
    FROM (VALUES (date '2024-01-05'), (date '2024-01-06')) AS v(d)
    ORDER BY d
    LIMIT 1;
  kind: value
exercises:
  - prompt: |
      Customer success wants **user 10's login streaks**: each run of consecutive login days. Columns: first day, last day, number of days. Oldest first.
    solution: |
      WITH days AS (
        SELECT DISTINCT occurred_at::date AS d
        FROM events WHERE user_id = 10 AND event_name = 'login'
      ),
      grouped AS (
        SELECT d, d - row_number() OVER (ORDER BY d)::int AS grp FROM days
      )
      SELECT min(d), max(d), count(*)
      FROM grouped
      GROUP BY grp
      ORDER BY min(d);
    hints:
      - "Distinct login days first. On consecutive days, date minus row_number gives the same value."
      - "That value is the island id: GROUP BY it, then min, max and count per island."
      - "… grouped AS (SELECT d, d - row_number() OVER (ORDER BY d)::int AS grp FROM days) SELECT min(d), max(d), count(*) FROM grouped GROUP BY grp ORDER BY min(d);"
    explain: |
      Dates go up by 1 per day, row numbers go up by 1 per row. While days are consecutive, both rise together and the difference stays put. A skipped day makes the date jump by 2 while the row number moves by 1, so the difference changes: a new island.
  - prompt: |
      The growth team wants the **5 longest login streaks across all users**. Columns: user_id, first day, days. Longest first; ties by user_id, then first day.
    solution: |
      WITH days AS (
        SELECT DISTINCT user_id, occurred_at::date AS d
        FROM events WHERE event_name = 'login'
      ),
      grouped AS (
        SELECT user_id, d, d - row_number() OVER (PARTITION BY user_id ORDER BY d)::int AS grp FROM days
      ),
      streaks AS (
        SELECT user_id, min(d) AS first_day, count(*) AS days
        FROM grouped GROUP BY user_id, grp
      )
      SELECT user_id, first_day, days
      FROM streaks
      ORDER BY days DESC, user_id, first_day
      LIMIT 5;
    ordered: true
    hints:
      - "Same trick, but per user: add PARTITION BY user_id to row_number, and group by (user_id, grp)."
      - "Then sort the streaks and keep 5."
      - "… grouped AS (SELECT user_id, d, d - row_number() OVER (PARTITION BY user_id ORDER BY d)::int AS grp FROM days), streaks AS (SELECT user_id, min(d) AS first_day, count(*) AS days FROM grouped GROUP BY user_id, grp) …"
    explain: |
      The island id only makes sense **within one user**, so both the numbering and the grouping include user_id.
  - prompt: |
      How many users have **at least one streak of 7 or more** consecutive login days? One number.
    solution: |
      WITH days AS (
        SELECT DISTINCT user_id, occurred_at::date AS d
        FROM events WHERE event_name = 'login'
      ),
      grouped AS (
        SELECT user_id, d - row_number() OVER (PARTITION BY user_id ORDER BY d)::int AS grp FROM days
      ),
      streaks AS (
        SELECT user_id, count(*) AS days FROM grouped GROUP BY user_id, grp
      )
      SELECT count(DISTINCT user_id) FROM streaks WHERE days >= 7;
    hints:
      - "Build the streaks per user, as in the last exercise."
      - "Keep streaks with days >= 7, then count distinct users (one user can have several)."
      - "… SELECT count(DISTINCT user_id) FROM streaks WHERE days >= 7;"
    explain: |
      `count(DISTINCT user_id)`, not `count(*)`: a user with three long streaks is still one user.
keyidea:
  - "**Islands** = runs of consecutive values; **gaps** = the holes between them."
  - "Trick: `value - row_number() OVER (ORDER BY value)` is constant within a run of consecutive values. Group by it."
  - "Deduplicate first (one row per day), or repeats break the arithmetic."
  - "Add `PARTITION BY entity` to the row_number and group by (entity, island id) for per-user streaks."
  - "Alternative: `lag()` to flag where a new run starts, then a running `sum` of the flags as the island id."
reasoning:
  - kind: bug
    prompt: |
      Login streaks use `day - row_number() OVER (PARTITION BY user_id ORDER BY day)` as the island key. Users who log in **twice on one day** get broken streaks. Why?
    choices:
      - text: "The duplicate day takes **two** row numbers, so the key shifts by one after it and the streak splits. Reduce to one row per user per day first (DISTINCT), then number."
        correct: true
        why: |
          The trick works because consecutive days and consecutive row numbers rise together. Duplicates break the lockstep.
      - text: row_number should be rank.
        why: rank also leaves gaps after ties, which breaks the key the same way. dense_rank would work, but deduplicating states the intent.
      - text: Dates can't be subtracted from integers.
        why: "`date - integer` is valid in Postgres and gives a date."
    takeaway: |
      Gaps-and-islands needs **one row per step**. Deduplicate before numbering.
video:
  why:
    - show: "Day nine of your streak"
      say: "You know those apps that say, nine day streak, don't break it now? Somebody has to work that number out. And the login table doesn't know anything about streaks. It just has dates."
    - show: "Each row only knows itself"
      say: "Nothing in a row says, I'm day four of nine. So how do you get the rows to discover that they belong together? The answer is one of my favourite tricks in all of SQL."
  how:
    - show: "Two people climbing stairs"
      say: "Imagine two people climbing stairs side by side. One goes up a step for every date. The other goes up a step for every row. As long as the days are consecutive, they climb together, and the distance between them never changes. Miss a day, and one jumps ahead."
    - show: "The gap is the name of the streak"
      say: "So subtract the row number from the date. For every day in the same streak, you get exactly the same answer. That answer means nothing by itself. It's just a label. But now you can group by it."
      code: |
        login_day - row_number() OVER (
          PARTITION BY user_id ORDER BY login_day)::int
    - show: "One row per day"
      say: "It only works if there's one row for each day. If someone logs in twice on Monday, the two climbers fall out of step. So make the days distinct first."
  recap:
    - show: "Watch it once more"
      say: "If that felt like a magic trick, that's normal. Play the animation again, slowly, and do the subtraction yourself on paper. It clicks, and then you never forget it."
---
## Why

Product asks: *"What's the longest login streak a user has had?"* Streaks are **runs of consecutive days**. Each row only knows its own date; nothing in a row says "I'm part of a 9-day streak". This shape is everywhere: uptime periods, consecutive failed payments, a server's error bursts, seats booked side by side. It's called **gaps and islands**.

## What

On consecutive days, the date and the row number both go up by exactly 1. So their **difference stays constant**, and changes when a day is skipped:

```viz
type: steps
steps:
  - caption: "Login days for one user."
    say: "These are the days one person logged in."
    tables: [{name: days, cols: [day], rows: [[Jan 5], [Jan 6], [Jan 7], [Jan 10], [Jan 11]]}]
  - caption: "Number them in order with row_number()."
    say: "We number them, in order. One, two, three."
    tables: [{name: days, cols: [day, rn], rows: [[Jan 5, 1], [Jan 6, 2], [Jan 7, 3], [Jan 10, 4], [Jan 11, 5]]}]
  - caption: "Subtract: on consecutive days the result stays constant (Jan 4), then jumps when a day is skipped (Jan 6). That value names the island."
    say: "Now take the number away from the date. As long as the days run together, the answer stays the same. Skip a day, and it jumps."
    tables: [{name: days, cols: [day, rn, day − rn], rows: [[Jan 5, 1, Jan 4], [Jan 6, 2, Jan 4], [Jan 7, 3, Jan 4], [Jan 10, 4, Jan 6], [Jan 11, 5, Jan 6]], highlight: [0, 1, 2]}]
  - caption: "GROUP BY that value: two streaks, 3 days and 2 days."
    say: "So we group by that answer, and there you go. One streak of three days, and one of two."
    tables: [{name: streaks, cols: [start, finish, days], rows: [[Jan 5, Jan 7, 3], [Jan 10, Jan 11, 2]], highlight: [0]}]
```

`GROUP BY` that difference: two islands, Jan 5–7 (3 days) and Jan 10–11 (2 days).

## How

```sql
WITH days AS (SELECT DISTINCT user_id, occurred_at::date AS d FROM events WHERE event_name = 'login'),
grouped AS (
  SELECT user_id, d, d - row_number() OVER (PARTITION BY user_id ORDER BY d)::int AS grp
  FROM days
)
SELECT user_id, min(d) AS start, max(d) AS finish, count(*) AS days
FROM grouped
GROUP BY user_id, grp;
```

## Gotcha

Two logins on the same day give two rows with the same date but different row numbers, which splits one island into two. Always reduce to **one row per unit** (`DISTINCT … ::date`) before applying the trick.
