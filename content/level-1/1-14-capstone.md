---
level: 1
title: "Capstone: Monday morning at ShopKart"
capstone: true
example: |
  -- Explore before you answer. Open Schema (top right) too.
  SELECT * FROM customers LIMIT 5;
exercises:
  - prompt: |
      **Marketing:** *"I need Bangalore customers who joined in 2024 and gave us an email. Name and email please, newest signup first. If two signed up the same day, lower id first."*

      Careful: the city is typed in many different ways.
    solution: |
      SELECT name, email
      FROM customers
      WHERE lower(trim(city)) = 'bangalore'
        AND signup_date >= '2024-01-01' AND signup_date < '2025-01-01'
        AND email IS NOT NULL
      ORDER BY signup_date DESC, id;
    ordered: true
    explain: |
      - `lower(trim(city)) = 'bangalore'` catches every spelling of the city.
      - A half-open 2024 range on `signup_date`.
      - `email IS NOT NULL`, because they asked for customers who gave an email.
      - Sort newest first, with id as the tie-breaker.
  - prompt: |
      **Ops:** *"Show me the 5 most recent cancelled orders that used a coupon: id, when it was placed, and the coupon."*
    solution: |
      SELECT id, ordered_at, coupon_code
      FROM orders
      WHERE status = 'cancelled' AND coupon_code IS NOT NULL
      ORDER BY ordered_at DESC
      LIMIT 5;
    ordered: true
    explain: |
      Filter (two conditions, one of them a NULL check) → sort newest first → keep 5.
  - prompt: |
      **Finance:** *"Which in-stock products make more than ₹1,000 margin per unit? Name and margin rounded to whole rupees, biggest margin first; break ties alphabetically."*
    solution: |
      SELECT name, round(price - cost) AS margin
      FROM products
      WHERE stock > 0 AND price - cost > 1000
      ORDER BY margin DESC, name;
    ordered: true
    explain: |
      - `WHERE` can't use the alias `margin` (it runs before `SELECT`), so it repeats `price - cost`.
      - `ORDER BY` runs after `SELECT`, so it **can** use `margin`.
  - prompt: |
      **Support:** *"Orders from the Diwali rush, 31 October to 2 November 2024, India time, all three days, that are still open (pending or shipped). Give me id and status."*
    solution: |
      SELECT id, status
      FROM orders
      WHERE (ordered_at AT TIME ZONE 'Asia/Kolkata') >= '2024-10-31'
        AND (ordered_at AT TIME ZONE 'Asia/Kolkata') <  '2024-11-03'
        AND status IN ('pending', 'shipped');
    explain: |
      - Convert to India's clock **first**: an order at 30 Oct 20:00 UTC is already 31 Oct in India.
      - A half-open range: from 31 Oct 00:00 up to (but not including) 3 Nov, covering all three days.
      - `IN` for the two open statuses.
keyidea:
  - "Translate first: **which table, which rows, which columns, what order, how many.**"
  - Clean messy text before comparing; decide what NULLs should do; use half-open time ranges.
  - "Execution order explains most surprises: FROM → WHERE → SELECT → ORDER BY → LIMIT."
reasoning:
  - kind: concept
    prompt: |
      A stakeholder request lands in Slack. What's the most useful first move?
    choices:
      - text: Start typing SELECT and iterate until the output looks plausible.
        why: '"Looks plausible" is how trap-ridden answers ship (wrong dates, lost NULLs, duplicates).'
      - text: "Translate the request first (which table, which rows, which columns, what order, how many), then look at the data you'll filter on."
        correct: true
        why: |
          Most wrong answers come from misreading the question or the data (messy text, NULLs, time zones), not from syntax. Two minutes of translation and exploration prevents them.
      - text: Ask for the request to be rewritten in SQL.
        why: Stakeholders speak business; translating is the analyst's job.
    takeaway: |
      **Translate, explore, then build.** The query is the last step, not the first.
video:
  why:
    - show: "Monday morning, four messages"
      say: "Alright, take a sip of your chai. It's Monday at ShopKart, and four teams have already messaged you before standup. No lesson today. No hints. Just you and the questions, exactly like a real morning."
  how:
    - show: "Don't touch the keyboard yet"
      say: "I want you to do something that'll feel slow. Read the request twice. Then say, in plain words, which table, which rows, which columns, and in what order. Only then start typing. People who skip this step type more, not less."
    - show: "There's a trap in every one"
      say: "And I'll be fair with you. Each of these hides something from this level. Messy text. A missing value. A date that isn't quite what it seems. If your first answer comes easily, be a little suspicious of it."
  recap:
    - show: "Getting stuck is the lesson"
      say: "And if you get stuck, good. That's the moment the learning actually happens. Go back to one lesson, find the piece you need, and come back. That's not cheating. That's the job."
---
## The scenario

It's Monday morning at ShopKart. Four teams each dropped a request in Slack before standup. No hints this time: just you, the data and everything from Levels 0 and 1.


```viz
type: pipeline
title: "how to approach each request"
cols: [stage, what you do]
intro: "Monday morning at ShopKart: no hints, so use the same four moves on every request."
steps:
  - ["Translate", "Which table? Which rows? Which columns? What order? How many?"]
  - ["Explore", "Look at the data you will filter on, in Try it"]
  - ["Build up", "FROM and WHERE first, check the rows, then sort and limit"]
  - ["Check traps", "Messy text, NULLs, dates vs timestamps, time zones"]
```

## How to approach each request

1. **Translate** the request: which table? which rows? which columns? what order? how many?
2. **Explore** first: run small queries in *Try it* to look at the data you'll filter on.
3. **Build up**: start with `FROM` and `WHERE`, check the rows, then add sorting and limits.
4. If the grader says you're off, read its message: it tells you *how* you're off (row count, a specific value, or the order).

You can still reveal each solution, but try for at least 10 minutes first. Struggling is where the learning happens.

## Gotcha

Every request contains a trap from this level: messy text, NULLs, timestamps vs dates, aliases in `WHERE`, or time zones. If your first answer looks right, ask yourself which trap you might have walked into.
