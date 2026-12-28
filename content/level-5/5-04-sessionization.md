---
level: 5
title: "Case study: sessionization"
dataset: logs
example: |
  -- User 42's requests with the gap since their previous request.
  SELECT ts, endpoint,
         ts - lag(ts) OVER (ORDER BY ts) AS gap
  FROM requests
  WHERE user_id = 42
  ORDER BY ts;
predict:
  question: "How many requests did user 42 make in the two weeks?"
  sql: |
    SELECT count(*) FROM requests WHERE user_id = 42;
  kind: value
exercises:
  - prompt: |
      Product wants **user 42's sessions**. A new session starts with the user's first request, or after **more than 30 minutes** of inactivity. Columns: session number (1, 2, …), start, end, requests. In time order.
    solution: |
      WITH r AS (
        SELECT id, ts,
               CASE WHEN ts - lag(ts) OVER (ORDER BY ts, id) <= interval '30 minutes' THEN 0 ELSE 1 END AS new_session
        FROM requests WHERE user_id = 42
      ),
      numbered AS (
        SELECT ts, sum(new_session) OVER (ORDER BY ts, id) AS session
        FROM r
      )
      SELECT session, min(ts), max(ts), count(*)
      FROM numbered
      GROUP BY session
      ORDER BY session;
    ordered: true
    hints:
      - "Step 1: flag each request that starts a session (gap > 30 min, or no previous request: lag is NULL)."
      - "Step 2: a running sum of the flags numbers the sessions 1, 2, 3… Step 3: GROUP BY that number."
      - "… CASE WHEN ts - lag(ts) OVER (ORDER BY ts, id) <= interval '30 minutes' THEN 0 ELSE 1 END AS new_session … sum(new_session) OVER (ORDER BY ts, id) AS session …"
    explain: |
      The **flag + running sum** pattern turns "where does a new group start?" into group ids. Writing the CASE as `<= 30 min THEN 0 ELSE 1` handles the first request too: its lag is NULL, the comparison is unknown, so it falls to ELSE and starts session 1.
  - prompt: |
      How many **sessions** in total across all logged-in users (`user_id` not NULL), same 30-minute rule? One number.
    solution: |
      WITH r AS (
        SELECT user_id,
               CASE WHEN ts - lag(ts) OVER (PARTITION BY user_id ORDER BY ts, id) <= interval '30 minutes' THEN 0 ELSE 1 END AS new_session
        FROM requests WHERE user_id IS NOT NULL
      )
      SELECT sum(new_session) FROM r;
    hints:
      - "Same flag, but per user: PARTITION BY user_id."
      - "Every session starts with exactly one flagged request, so the total number of sessions = the sum of the flags."
      - "WITH r AS (SELECT user_id, CASE WHEN ts - lag(ts) OVER (PARTITION BY user_id ORDER BY ts, id) <= interval '30 minutes' THEN 0 ELSE 1 END AS new_session FROM requests WHERE user_id IS NOT NULL) SELECT sum(new_session) FROM r;"
    explain: |
      No need to number sessions just to count them: each session has one start.
  - prompt: |
      What's the **average number of requests per session** and the **average session length in minutes** (last request minus first), both rounded to 2 decimals?
    solution: |
      WITH r AS (
        SELECT user_id, id, ts,
               CASE WHEN ts - lag(ts) OVER (PARTITION BY user_id ORDER BY ts, id) <= interval '30 minutes' THEN 0 ELSE 1 END AS new_session
        FROM requests WHERE user_id IS NOT NULL
      ),
      numbered AS (
        SELECT user_id, ts, sum(new_session) OVER (PARTITION BY user_id ORDER BY ts, id) AS session FROM r
      ),
      sessions AS (
        SELECT user_id, session, count(*) AS n, extract(epoch FROM max(ts) - min(ts)) / 60 AS minutes
        FROM numbered GROUP BY user_id, session
      )
      SELECT round(avg(n), 2), round(avg(minutes)::numeric, 2) FROM sessions;
    hints:
      - "Build full sessions (user_id, session number) as in exercise 1, but partitioned by user."
      - "Per session: count(*) and max(ts) - min(ts); extract(epoch FROM interval) / 60 gives minutes."
      - "… sessions AS (SELECT user_id, session, count(*) AS n, extract(epoch FROM max(ts) - min(ts)) / 60 AS minutes FROM numbered GROUP BY user_id, session) SELECT round(avg(n), 2), round(avg(minutes)::numeric, 2) FROM sessions;"
    explain: |
      Most sessions here are a single request (length 0), which is typical of real API logs. That's why product teams also report the **median** and the share of one-request "bounce" sessions.
keyidea:
  - "**Sessionization**: group a user's events into visits separated by an inactivity gap (commonly 30 minutes)."
  - "Pattern: `lag()` → flag new-session rows → running `sum()` of flags = session id → GROUP BY it."
  - "Write the flag so the first row (lag is NULL) counts as a new session."
  - "Total sessions = sum of the flags; no need to number them just to count."
reasoning:
  - kind: concept
    prompt: |
      You split each user's requests into sessions where a gap exceeds a threshold. What happens if you pick **1 minute** instead of 30?
    choices:
      - text: "Sessions get chopped: someone reading a page for 2 minutes starts a 'new session'. Session counts inflate and session length shrinks."
        correct: true
        why: |
          The threshold is a business definition, not a technical detail. Choose it from how people actually use the product (look at the gap distribution) and state it in the report.
      - text: Nothing important; it's only a display setting.
        why: It changes every session metric.
      - text: Queries get slower.
        why: Speed is the same; the meaning changes.
    takeaway: |
      A session threshold **defines** the metric. Pick it deliberately and document it.
video:
  why:
    - show: "When did you stop watching?"
      say: "You're watching videos on your phone. You put it down, and go make tea. When did that visit end? You never said goodbye. The app has no idea. It just stops hearing from you."
    - show: "Look at the silence"
      say: "So how do we work out where one visit ends and the next begins? We look at the silences. If you were quiet for more than, let's say, thirty minutes, we'll call the next thing you do a new visit."
  how:
    - show: "One: how long was the pause?"
      say: "It takes three small steps. First, for each action, look back at the one before it, and measure the gap. You know this one. It's lag."
    - show: "Two: mark the new ones"
      say: "Second, if the gap's too long, put down a one. Otherwise, a zero. And the very first action has nothing before it, so make sure that counts as a new visit too."
    - show: "Three: add up the ones"
      say: "And third, run a total over those ones and zeros. Every time you hit a one, the number goes up. And that number is your visit number. It's beautiful, isn't it?"
      code: |
        sum(is_new) OVER (
          PARTITION BY user_id ORDER BY ts)
  recap:
    - show: "Thirty minutes is a choice"
      say: "Now, nobody handed us thirty minutes from the heavens. We picked it. Choose ten, and people seem to visit more often, but stay for less time. So write your choice down, and don't change it quietly."
---
## Why

Product asks *"how long do people use the app per visit?"* The logs only have individual requests with timestamps. There's no "session" column, because the server doesn't know when a visit ends; the user just stops. We have to **infer visits from gaps in time**.

## What

Rule: a new session starts when the gap since the user's previous request is more than 30 minutes.

```viz
type: steps
steps:
  - caption: "One user's requests, with the gap since their previous request."
    say: "Here's one person's activity, and how long they were quiet before each step."
    tables: [{name: requests, cols: [ts, gap], rows: [["09:00", "-"], ["09:05", 5 min], ["09:20", 15 min], ["13:10", 3 h 50], ["13:12", 2 min]]}]
  - caption: "Flag the rows that start a session: the first one, and any gap over 30 minutes."
    say: "We put a one wherever a new visit begins. That's the very first row, and any time they were gone for more than thirty minutes."
    tables: [{name: requests, cols: [ts, gap, new_session], rows: [["09:00", "-", 1], ["09:05", 5 min, 0], ["09:20", 15 min, 0], ["13:10", 3 h 50, 1], ["13:12", 2 min, 0]], highlight: [0, 3]}]
  - caption: "A running sum of the flags numbers the sessions: 1, 1, 1, 2, 2."
    say: "And then we add up those ones as we go down. And just like that, every row knows which visit it belongs to."
    tables: [{name: requests, cols: [ts, new_session, session], rows: [["09:00", 1, 1], ["09:05", 0, 1], ["09:20", 0, 1], ["13:10", 1, 2], ["13:12", 0, 2]], highlight: [3, 4]}]
```

This is gaps-and-islands (Level 3) with a different island rule: instead of "consecutive days", "within 30 minutes".

## How

```sql
WITH r AS (
  SELECT user_id, ts,
         CASE WHEN ts - lag(ts) OVER (PARTITION BY user_id ORDER BY ts) <= interval '30 minutes'
              THEN 0 ELSE 1 END AS new_session
  FROM requests WHERE user_id IS NOT NULL
)
SELECT user_id, ts, sum(new_session) OVER (PARTITION BY user_id ORDER BY ts) AS session
FROM r;
```

## Gotcha

The 30-minute threshold is a **decision**, not a fact, and it changes every metric downstream. 10 minutes gives more, shorter sessions; 60 gives fewer, longer ones. Pick it deliberately, document it, and keep it the same across reports, or "session length went up 40%" may just mean someone changed the threshold.
