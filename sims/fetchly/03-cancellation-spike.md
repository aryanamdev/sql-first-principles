---
title: Why did cancellations spike on 12 March?
from: { name: Rohan Mehta, role: Customer Support Lead }
brief: |
  12 March was chaos for my team, tons of cancellations. Is our app broken? Do I need more agents?
frame:
  kind: frame
  prompt: |
    To decide whether 12 March was really unusual, what should you compare it against?
  choices:
    - text: The total number of cancellations on other days
      why: Raw counts move with order volume. A busy day has more of everything.
    - text: "The cancellation **rate**, split by city, against a normal day"
      correct: true
      why: |
        A rate removes the effect of volume, and splitting by city shows whether it is everywhere (an app problem) or one place (a local event).
    - text: The number of support tickets
      why: That's Rohan's symptom, not the cause.
  takeaway: |
    Compare **rates, not counts**, and split by the dimension that separates causes (here: city).
task:
  prompt: |
    For 12 March 2024 (India time), per city: total orders, cancelled orders, and the cancellation rate as a percentage rounded to 1 decimal.

    Columns: `city`, `orders`, `cancelled`, `cancel_pct`, sorted by city.
  solution: |
    SELECT s.city, count(*) AS orders,
           count(*) FILTER (WHERE o.status = 'cancelled') AS cancelled,
           round(100.0 * count(*) FILTER (WHERE o.status = 'cancelled') / count(*), 1) AS cancel_pct
    FROM orders o
    JOIN dark_stores s ON s.id = o.store_id
    WHERE (o.placed_at AT TIME ZONE 'Asia/Kolkata')::date = '2024-03-12'
    GROUP BY s.city
    ORDER BY s.city;
  ordered: true
  hints:
    - "The city comes from the store (`dark_stores`), not from what the customer typed."
    - "Filter on `(placed_at AT TIME ZONE 'Asia/Kolkata')::date = '2024-03-12'`."
review:
  kind: ai
  prompt: |
    The AI assistant counted cancellations by hour of day across **all of March** and concluded: *"Most cancellations happen between 5 and 10 pm. Evening staffing is the problem; add evening support agents."*
  sql: |
    SELECT extract(hour FROM placed_at AT TIME ZONE 'Asia/Kolkata') AS hour, count(*) AS cancellations
    FROM orders
    WHERE status = 'cancelled' AND placed_at AT TIME ZONE 'Asia/Kolkata' >= '2024-03-01'
    GROUP BY 1 ORDER BY 2 DESC;
  choices:
    - text: Hours should be in UTC.
      why: India time is right for a business question about evenings in India.
    - text: "Evenings have far **more orders**, so they have more cancellations even at a normal rate. Look at the rate, and at 12 March in Mumbai, before blaming staffing."
      correct: true
      sql: |
        SELECT extract(hour FROM placed_at AT TIME ZONE 'Asia/Kolkata') AS hour, count(*) AS orders,
               round(100.0 * count(*) FILTER (WHERE status = 'cancelled') / count(*), 1) AS cancel_pct
        FROM orders WHERE placed_at AT TIME ZONE 'Asia/Kolkata' >= '2024-03-01'
        GROUP BY 1 ORDER BY 1;
      why: |
        Counts follow volume. Most hours cancel at a similar rate; the real outlier is one evening in one city. Hiring evening agents would treat a one-off weather event as a permanent problem.
    - text: It should count DISTINCT order ids.
      why: Each order appears once in `orders`; DISTINCT changes nothing.
  takeaway: |
    A count that follows volume isn't evidence. **Normalise** (divide by orders) before you conclude anything.
memo:
  prompt: |
    Reply to Rohan: was the app broken, and does he need more agents?
  rubric:
    - Answers both questions directly.
    - Gives the Mumbai rate vs a normal day.
    - Shows it was local (other cities normal).
    - Suggests a cheap, specific action for next time.
  sample: |
    **Not the app, and no new agents needed.** On 12 March Mumbai cancelled 52% of orders (12 of 23); Bangalore 0% and Delhi NCR 3%, against about 6% on a normal day.

    Everything else in Mumbai points to the heavy rain that evening (4 to 10 pm): deliveries there slowed sharply at the same time.

    **For next time:** when the weather alert fires, pause the 10-minute promise in that city and show a realistic time. Fewer customers cancel when the promise is honest.
---
Cancelled orders have `status = 'cancelled'` and no row in `deliveries`.
