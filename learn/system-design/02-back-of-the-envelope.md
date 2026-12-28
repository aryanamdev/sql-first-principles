---
title: Back-of-the-envelope estimates
module: 0
minutes: 9
keyidea:
  - Turn users into **requests per second**. Daily actions ÷ ~100,000 seconds in a day (86,400, rounded) gives the average, and the peak is often 2 to 10× that.
  - Turn records into **storage**. Size of one record × records per day × days kept.
  - Rough numbers (within 2 to 3×) are enough to choose a design. Precision is not the point; **orders of magnitude** are.
reasoning:
  - kind: concept
    prompt: |
      A college notice app has **20,000 students**. Each opens it about **5 times a day**, and each open makes about **4 requests**. Roughly what average load must the server handle?
    choices:
      - text: "About 4 requests per second on average, with peaks of maybe 20 to 40."
        correct: true
        why: |
          20,000 × 5 × 4 = 400,000 requests a day. A day is about 100,000 seconds, so that's about 4 requests per second, with morning peaks several times higher. **One small server handles this easily.** No cluster, no cache needed yet.
      - text: "About 4,000 requests per second."
        why: That's off by a factor of 1,000. It would mean every student opening the app constantly. Writing the multiplication down catches errors like this.
      - text: "About 400,000 requests per second."
        why: That's the daily total, not per second. Mixing up time units is the most common estimation mistake.
    takeaway: |
      Write the arithmetic down. A thirty-second estimate tells you whether you need one server or a hundred.
video:
  why:
    - show: "How many piano tuners?"
      say: "How many cups of tea are sold in Mumbai every day? You don't know. I don't know. But we could work it out. Roughly how many people, how many cups each, how many at home. In two minutes, we'd have something useful."
    - show: "You need numbers"
      say: "One server or a hundred? Do we need a cache? You can't answer without numbers, and you'll never have exact ones. So engineers estimate, on the back of an envelope."
  how:
    - show: "Users to requests per second"
      say: "Multiply daily users by actions per user, and divide by about a hundred thousand, the seconds in a day. That's your average load. Peaks are often two to ten times higher."
      code: |
        1M users × 30 requests ÷ 100,000 s
        ≈ 300 per second, peak ~2,000
    - show: "Records to storage"
      say: "For storage, multiply the size of one record by records per day by days you keep it. A million orders a day at one kilobyte each is about a hundred and eighty gigabytes a year."
    - show: "Orders of magnitude"
      say: "Rough is fine. If the numbers are off by two times, the design usually doesn't change. What you're looking for is the order of magnitude, and which side, reads or writes, carries the load."
    - show: "Round everything"
      say: "And please round. A day has eighty six thousand four hundred seconds. Call it a hundred thousand. Nobody's going to build a different system because of the difference, and now you can do it in your head."
  recap:
    - show: "Write the arithmetic down"
      say: "Write the arithmetic down. Thirty seconds of maths tells you whether you need one server or a hundred."
    - show: "Design for the peak"
      say: "And always estimate the peak, because systems fail at the worst possible moment."
    - show: "Say your guesses out loud"
      say: "Say the guess out loud, too. I'm assuming ten orders a day. Then if you're wrong, somebody can correct a number, rather than arguing with your whole design."
---
## Why

Should this run on one server or a hundred? Will the database fit on one disk? Do we need a cache? You can't answer any of these without numbers, and you won't have exact ones. Engineers estimate on the back of an envelope: rough, quick and good enough to decide.

```guess
q: "A million orders a day: roughly how many per second on average?"
options:
  - "1,000"
  - "100"
  - "12"
answer: 2
why: "A day has about 100,000 seconds (86,400). A million divided by that is about 12. At peak times, count on several times as many."
```

## What

Three conversions do most of the work.

**1. Users → requests per second (RPS)**

```
daily active users × actions per user per day × requests per action
÷ 100,000 (seconds in a day, rounded from 86,400)
= average RPS
peak RPS ≈ 2 to 10 × average
```

**2. Data → storage**

```
size of one record × new records per day × days you keep it
```

**3. Useful sizes and speeds** (rounded, worth memorising):

| Thing | Rough size |
|---|---|
| A row with a few numbers and short text | 100 bytes to 1 KB |
| A compressed photo | 200 KB to 2 MB |
| One minute of HD video | 50 to 100 MB |
| One good server | handles ~1,000s of simple requests per second |
| One Postgres database on a good machine | ~10,000s of simple queries per second, terabytes of data |

## How

Example: a food-delivery app with **1 million daily users**, each placing **0.5 orders a day**.

- **Orders:** 500,000 a day ÷ 100,000 s ≈ **5 orders per second** on average. Lunch and dinner peaks: maybe **50 per second**.
- **Browsing:** say 30 requests per user per day → 30 million ÷ 100,000 ≈ **300 RPS**, peak **~2,000 RPS**.
- **Order storage:** ~1 KB per order × 500,000 a day × 365 ≈ **180 GB a year**. One database handles that comfortably.

Conclusion: the *writes* (orders) are small; the *reads* (browsing menus) are the load. That points straight to the next lesson: **cache** the menus.

The numbers are rough, and that's fine. The design decision (cache reads, one primary database is enough for writes) wouldn't change if they were off by 2×.

## Gotcha

Averages hide peaks. A payments system that handles its average load but falls over at 8 pm on a festival sale day has failed at exactly the wrong moment. Always estimate the peak and design for it.
