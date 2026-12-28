---
title: Cancellations have exploded
from: { name: Meghna Pillai, role: Operations Director }
free: true
brief: |
  Cancellations went from about 14% to 23% this quarter. Something's wrong with our hotels or our guests. What broke, and how do we fix it?
frame:
  kind: frame
  prompt: |
    The overall rate rose. What should you check first?
  choices:
    - text: Which hotel has the most cancellations
      why: The biggest hotel will have the most. And nothing yet says that this is about particular hotels.
    - text: "Whether each **kind** of booking cancels more often than before, or whether we simply sell more of the kind that always cancelled a lot"
      correct: true
      why: |
        An overall rate is a weighted average. It can move because behaviour changed, or because the mix did. Those two need completely different fixes.
    - text: Reviews from guests who cancelled
      why: Useful later. First find out whether anyone is behaving differently at all.
  takeaway: |
    When an average moves, ask whether the parts moved or only their weights.
task:
  prompt: |
    Compare stays with check-in from January to March (`Q1`) with April to June (`Q2`). For each quarter and each value of `flexible`: number of bookings and the cancellation rate in percent (cancelled ÷ all bookings, 1 decimal). Order by quarter, then `flexible`.

    Columns: `quarter`, `flexible`, `bookings`, `cancel_pct`.
  solution: |
    SELECT CASE WHEN check_in < date '2024-04-01' THEN 'Q1' ELSE 'Q2' END AS quarter,
           flexible,
           count(*) AS bookings,
           round(100.0 * count(*) FILTER (WHERE status = 'cancelled') / count(*), 1) AS cancel_pct
    FROM bookings
    GROUP BY 1, 2
    ORDER BY 1, 2;
  ordered: true
  hints:
    - "Make the quarter with `CASE` on `check_in`, and group by it and by `flexible`."
    - "`count(*) FILTER (WHERE status = 'cancelled')` gives the numerator."
    - "Multiply by 100.0 before dividing, so it isn't integer division."
review:
  kind: ai
  prompt: |
    The AI assistant concludes: *"Guests have become less reliable since April. Recommend a cancellation fee on every booking."* Your table shows flexible bookings at 30.3% in both quarters, and non-refundable at about 5% in both. What do you say?
  choices:
    - text: Agree. The overall rate rose by 9 points.
      why: It did, but neither group of guests changed at all.
    - text: "Nobody's behaviour changed. Flexible bookings went from 35% to 71% of all bookings, and they have always been cancelled about 30% of the time."
      correct: true
      why: |
        This is a **mix shift**. The number to explain isn't "why do guests cancel?", it's "why did we start selling twice as many flexible rates in April?".
    - text: The sample is too small to say.
      why: There are over 8,000 bookings in each quarter. Size isn't the problem.
  takeaway: |
    Before you blame people for a changed average, check whether you changed who is in it.
memo:
  prompt: |
    Reply to Meghna: what changed, what didn't, and what to decide now.
  rubric:
    - Says clearly that cancellation behaviour did not change within either type.
    - Names the cause (flexible share rose from 35% to 71%).
    - Points to who should be asked why (pricing or whoever changed the rates in April).
    - Offers a real decision, not a fee on everyone.
  sample: |
    **Nothing broke. We changed what we sell.** Flexible bookings are cancelled about 30% of the time and non-refundable ones about 5%. Both numbers are the same as last quarter.

    **What did change:** flexible rates went from 35% of bookings to 71% since April. That alone takes the total from 14% to 23%.

    **The real question is for pricing:** did we mean to do that? If yes, we should plan for it and sell a few rooms more than we have on quiet nights. If not, let's show the cheaper non-refundable rate first again.

    I wouldn't add a fee for everyone. It would punish guests whose behaviour hasn't changed.
---
Overall rates to compare with: 13.8% in Q1 and 22.9% in Q2.
