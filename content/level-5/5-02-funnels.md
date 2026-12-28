---
level: 5
title: "Case study: funnel conversion"
dataset: saas
example: |
  -- How many users reached each step at least once?
  SELECT count(DISTINCT user_id) FILTER (WHERE event_name = 'signup')          AS signed_up,
         count(DISTINCT user_id) FILTER (WHERE event_name = 'create_project')  AS created_project,
         count(DISTINCT user_id) FILTER (WHERE event_name = 'invite_teammate') AS invited
  FROM events;
predict:
  question: "Can a funnel step ever have MORE users than the step before it? Count users who invited a teammate without ever creating a project."
  sql: |
    SELECT count(DISTINCT user_id)
    FROM events e
    WHERE event_name = 'invite_teammate'
      AND NOT EXISTS (SELECT 1 FROM events p WHERE p.user_id = e.user_id AND p.event_name = 'create_project');
  kind: value
exercises:
  - prompt: |
      Growth wants the funnel as **rows**: step name and number of users who reached it, in funnel order: `signup`, `create_project`, `invite_teammate`. Columns: step, users.
    solution: |
      SELECT event_name, count(DISTINCT user_id)
      FROM events
      WHERE event_name IN ('signup', 'create_project', 'invite_teammate')
      GROUP BY event_name
      ORDER BY CASE event_name WHEN 'signup' THEN 1 WHEN 'create_project' THEN 2 ELSE 3 END;
    ordered: true
    hints:
      - "count(DISTINCT user_id) per event_name: users, not events."
      - "Alphabetical order is wrong for a funnel. ORDER BY a CASE that maps each step to its position."
      - "… GROUP BY event_name ORDER BY CASE event_name WHEN 'signup' THEN 1 WHEN 'create_project' THEN 2 ELSE 3 END;"
    explain: |
      Funnels count **people**, not events: a user who created 5 projects reached the step once.
  - prompt: |
      Funnels need a **time window**. Per signup month: signups, users who created a project **within 7 days** of signing up, and users who **also** invited a teammate within 7 days of signing up. Columns: month (date), signups, activated, invited. Oldest first.
    solution: |
      WITH firsts AS (
        SELECT user_id,
               min(occurred_at) FILTER (WHERE event_name = 'signup')          AS signed_up,
               min(occurred_at) FILTER (WHERE event_name = 'create_project')  AS project,
               min(occurred_at) FILTER (WHERE event_name = 'invite_teammate') AS invite
        FROM events
        GROUP BY user_id
      )
      SELECT date_trunc('month', signed_up)::date, count(*),
             count(*) FILTER (WHERE project < signed_up + interval '7 days'),
             count(*) FILTER (WHERE project < signed_up + interval '7 days'
                                AND invite  < signed_up + interval '7 days')
      FROM firsts
      GROUP BY 1
      ORDER BY 1;
    ordered: true
    hints:
      - "One row per user with the **first** time they did each step: min(occurred_at) FILTER (WHERE event_name = '…'), GROUP BY user_id."
      - "A step counts if its first time is before signed_up + interval '7 days'. A step that never happened is NULL, and NULL < x is never true."
      - "Then GROUP BY signup month and count(*) FILTER (WHERE project < signed_up + interval '7 days'), and the same with AND invite < …"
    explain: |
      One pass over `events` builds a row per user with each step's first timestamp; everything after that is cheap. A strict funnel requires every earlier step (`project … AND invite …`), so each number is ≤ the one before. The 7-day window makes cohorts comparable: older months don't get extra time to convert.

      (A correlated `EXISTS` per step gives the same answer but scans the events table once per user per step: on 17,000 events that's seconds; on 17 billion it never finishes.)
  - prompt: |
      Product wants the **median hours** from signup to **first** project, over users who created one. One number, 1 decimal.
    solution: |
      WITH firsts AS (
        SELECT s.user_id,
               min(p.occurred_at) - s.occurred_at AS gap
        FROM events s
        JOIN events p ON p.user_id = s.user_id AND p.event_name = 'create_project'
        WHERE s.event_name = 'signup'
        GROUP BY s.user_id, s.occurred_at
      )
      SELECT round((percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM gap) / 3600))::numeric, 1)
      FROM firsts;
    hints:
      - "First project per user = min(occurred_at). Subtracting timestamps gives an interval."
      - "extract(epoch FROM interval) / 3600 = hours. The median is percentile_cont(0.5) WITHIN GROUP (ORDER BY …)."
      - "… SELECT round((percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM gap) / 3600))::numeric, 1) FROM firsts;"
    explain: |
      Time-to-convert is skewed (a few users take weeks), so the **median** describes the typical user far better than the average.
keyidea:
  - "A **funnel** counts distinct users reaching each step, in order. Conversion = step N users ÷ step N−1 users."
  - "Define a **time window** (\"within 7 days of signup\") or old cohorts look better just because they've had longer."
  - "Strict funnels require earlier steps: `activated AND invited`. Otherwise later steps can exceed earlier ones."
  - "Use the **median** (`percentile_cont(0.5) WITHIN GROUP (ORDER BY x)`) for time-to-convert; averages are wrecked by stragglers."
reasoning:
  - kind: bug
    prompt: |
      The funnel says **16,818** people logged in, more than ever signed up. What's wrong with the count?
    sql: SELECT count(*) FROM events WHERE event_name = 'login';
    choices:
      - text: "It counts **events**, not **people**. One user logs in many times. Funnels count distinct users per step."
        correct: true
        sql: SELECT count(DISTINCT user_id) FROM events WHERE event_name = 'login';
        why: 605 users actually logged in. Each funnel step answers "how many people got here?"
      - text: Logins include bots.
        why: Possibly, but the 28× gap is explained by repeat logins.
      - text: The events table has duplicates that need deleting.
        why: Repeat logins are real events, not duplicates.
    takeaway: |
      Funnels count **people** (`count(DISTINCT user_id)`), not events.
video:
  why:
    - show: "The queue at the canteen"
      say: "Two hundred people walk into a canteen. A hundred and fifty join the queue. Sixty actually eat. If you wanted to help, where would you look first? Not at the food. At the queue."
    - show: "Where do they give up?"
      say: "That's a funnel. People sign up, they create something, they invite a friend. And at each step, some of them drift away. Somebody's paying for all those signups. So you want to know exactly where they're lost."
  how:
    - show: "One row per person"
      say: "Start with one row for each person, and tick the boxes. Did they create a project? Yes or no. Did they invite someone? Then you just count the ticks."
    - show: "Count people, not clicks"
      say: "And count people. Please. One keen user who makes forty projects isn't forty successes. It's one very happy person. Count the events, and your funnel will look wonderful, and be completely wrong."
    - show: "Give everyone the same time"
      say: "And be fair. Someone who joined in January has had months to invite a friend. Someone from last week has had days. So give everybody the same window, say fourteen days, or you're comparing two different things."
  recap:
    - show: "Find the biggest leak"
      say: "You don't need to fix every step. Find the one that loses the most people, and tell the team about that one."
---
## Why

Tasklane's activation team owns one number: how many new users reach the "aha" moment (create a project, then invite a teammate). Marketing is buying signups; if they don't activate, that money is wasted. The team needs to see where people **drop off**, per signup month, within a fair time window.

## What

A funnel is a sequence of steps; each user either reached a step or didn't:

| step | users | conversion from previous |
|---|---|---|
| signup | 681 | |
| create_project | 530 | 78% |
| invite_teammate | 297 | 56% |

Decisions that change every number:

- **Window**: any time, or within 7 days?
- **Strictness**: must earlier steps happen first?
- **Unit**: users or accounts?

Write these down before writing SQL.


```viz
type: steps
steps:
  - caption: "One row per user with the first time they reached each step."
    say: "One line for each person, with the first time they reached each step."
    tables: [{name: firsts, cols: [user, signed_up, project, invite], rows: [[u1, "Mon 09:00", "Mon 10:00", "Tue 12:00"], [u2, "Mon 11:00", "Fri 09:00", null], [u3, "Tue 08:00", null, null], [u4, "Wed 14:00", "Wed 15:00", null]]}]
  - caption: "Count users whose step happened within 7 days: every step is a subset of the one before."
    say: "And now we count who got there within a week. Each step can only be as big as the one before it."
    tables: [{name: funnel, cols: [step, users, conversion], rows: [[signup, 4, "100%"], [create_project, 3, "75%"], [invite_teammate, 1, "33%"]], highlight: [0, 1, 2]}]
```

## How

Collapse events into **one row per user with the first time of each step**, then flag and count:

```sql
WITH firsts AS (
  SELECT user_id,
         min(occurred_at) FILTER (WHERE event_name = 'signup')         AS signed_up,
         min(occurred_at) FILTER (WHERE event_name = 'create_project') AS project
  FROM events
  GROUP BY user_id
)
SELECT count(*) AS signups,
       count(*) FILTER (WHERE project < signed_up + interval '7 days') AS activated
FROM firsts;
```

## Gotcha

Counting **events** instead of **users** inflates every step past the first: one enthusiastic user who creates 40 projects looks like 40 activations. Funnel numbers are always `count(DISTINCT user_id)` or one flag row per user.
