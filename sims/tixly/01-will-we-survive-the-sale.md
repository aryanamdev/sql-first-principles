---
title: Will we survive the big sale?
from: { name: Arjun Mehta, role: Co-founder }
free: true
brief: |
  A huge artist just confirmed a Mumbai show. Tickets open Saturday 12:00. Marketing expects "maybe 5 lakh people". Will the site hold up? What do we need to do? Keep it short, I'm not technical.
frame:
  kind: frame
  prompt: |
    Before designing anything, what number decides whether today's system survives?
  choices:
    - text: "Total visitors on the day (5 lakh)."
      why: |
        A daily total spread over 24 hours is gentle. 5 lakh visitors arriving in the **first few minutes** is a completely different load. The total hides the shape.
    - text: "**Peak requests per second** in the first minutes after 12:00, and which of those are reads vs writes."
      correct: true
      why: |
        Systems fail at their peak, not their average. And reads (viewing the event page) and writes (holding a seat, paying) stress different parts: reads can be cached, writes all reach the database.
    - text: "The number of seats in the venue."
      why: It matters for how many orders complete, but most traffic is people who never get a seat. Capacity is driven by demand, not supply.
  takeaway: |
    Size a system for its peak, and split the load into reads and writes. They have different fixes.
decisions:
  - kind: concept
    prompt: |
      Assume 5 lakh people arrive within about **5 minutes**, and each refreshes or clicks about **10 times** in that window. Roughly what peak load is that?
    choices:
      - text: "About 17 requests per second."
        why: That's 5 lakh × 10 spread over a whole day (86,400 s), not over 5 minutes. Mixing up the time window is the classic estimation mistake.
      - text: "About 17,000 requests per second."
        correct: true
        why: |
          500,000 × 10 = 5,000,000 requests in 300 seconds ≈ **16,700 per second**. A few times our normal capacity for page loads, and far beyond what one Postgres primary can take if every request queries it.
      - text: "About 5 million requests per second."
        why: 5 million is the total for the window, not per second.
    takeaway: |
      Write the arithmetic down: total requests ÷ the seconds they arrive in.
  - kind: tool
    prompt: |
      Most of those ~17,000 requests per second are people loading the **event page** (venue, price tiers, "tickets available"). What protects the database best?
    choices:
      - text: "Add more read replicas until it holds."
        why: Possible, but every replica repeats the same identical query thousands of times a second. Expensive and slow to set up before Saturday.
      - text: "Cache the event page (CDN for the static parts, Redis for availability with a few seconds' expiry)."
        correct: true
        why: |
          Everyone sees the same page. Serving it from a cache turns ~17,000 database queries a second into a handful. A few seconds of staleness in "tickets available" is acceptable; the seat hold itself stays exact (next ticket).
      - text: "Ask users to come back later if the site is slow."
        why: They will refresh harder, not leave. Retry storms make overload worse.
    takeaway: |
      Identical reads at huge volume are a caching problem, not a database problem.
review:
  kind: ai
  prompt: |
    The AI assistant wrote: *"5 lakh users per day is about 6 requests per second. Our current setup handles 500 RPS, so no changes are needed for Saturday."* What's wrong?
  choices:
    - text: "Nothing. 6 RPS is far below 500."
      why: The arithmetic is right for a day. The day is the wrong window.
    - text: "It averaged the load over 24 hours. The real load arrives in about 5 minutes, which is around 17,000 RPS, more than 30 times our capacity."
      correct: true
      why: |
        Sale traffic is a spike. The AI's number is correct and useless. Telling the founder "no changes needed" would have taken the site down at 12:00.
    - text: "It should have used 5 million users."
      why: Marketing said 5 lakh. The problem is the time window, not the head count.
  takeaway: |
    An estimate is only as good as its time window. Ask "when does this traffic arrive?" before dividing.
memo:
  prompt: |
    Reply to Arjun in plain words. Will the site hold? What will you change before Saturday, and what is the remaining risk?
  rubric:
    - Gives a direct answer first (no, not as it is today, and what makes it yes)
    - States the peak estimate with the arithmetic (about 17,000 requests per second in the first minutes)
    - Names the main change (cache the event page) and why it protects the database
    - Mentions what still needs care (seat holds and payments are writes and can't simply be cached)
  sample: |
    **Short answer: not as it is today, but it will with two changes.**

    **Why:** 5 lakh people arriving in about 5 minutes, refreshing ~10 times each, is roughly **17,000 requests per second**. We handle about 500 today. Most of that is people looking at the same event page.

    **What we'll do before Saturday:**
    - Serve the event page from a cache (CDN plus Redis, refreshed every few seconds). That removes almost all of the load from the database.
    - Load-test at 20,000 requests per second on Thursday.

    **Remaining risk:** buying a seat and paying can't be cached. I'm handling those separately (seat holds and payments are the next two tickets), and I'll share the load-test results Thursday evening.
---
**Data you have:** last year's biggest sale peaked at about 3,900 requests per second, 90% of them page views, and the site was down for 40 minutes. Today's capacity is about 500 requests per second before the database primary saturates.
