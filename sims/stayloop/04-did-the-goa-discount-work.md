---
title: The Goa discount is a hit
from: { name: Aditi Naik, role: Marketing Lead }
brief: |
  We've had 25% off in Goa since 1 April and the rooms are full! Nights sold are up 9%. I want to roll it out to every hotel. Can you put the result on one slide?
frame:
  kind: frame
  prompt: |
    How do you judge whether the discount worked?
  choices:
    - text: Compare Goa's nights sold before and after 1 April
      why: The season changed at the same time. You'd be measuring the weather and the discount together.
    - text: "Compare Goa's change with **Kochi's** over the same months, in nights **and** in revenue"
      correct: true
      why: |
        Kochi has the same kind of hotels, the same season and no discount. Its change shows what would probably have happened anyway. And the goal was money, so nights alone aren't enough.
    - text: Ask guests whether they liked the discount
      why: They did. Everybody likes paying less.
  takeaway: |
    To judge a change, you need something similar that didn't change. And measure the goal, not the easiest number.
task:
  prompt: |
    For the beach hotels, per city and period (check-in before 1 April 2024: `before`; from 1 April: `after`), completed stays only: room-nights and revenue in thousands of rupees (rounded to whole thousands). Order by city, then `before` first.

    Count each stay in the period of its check-in date.

    Columns: `city`, `period`, `room_nights`, `revenue_k`.
  solution: |
    SELECT h.city,
           CASE WHEN b.check_in < date '2024-04-01' THEN 'before' ELSE 'after' END AS period,
           sum(b.nights) AS room_nights,
           round(sum(b.nights * b.rate) / 1000) AS revenue_k
    FROM bookings b
    JOIN hotels h ON h.id = b.hotel_id
    WHERE h.kind = 'beach' AND b.status = 'stayed'
    GROUP BY 1, 2
    ORDER BY 1, 2 DESC;
  ordered: true
  hints:
    - "Filter `kind = 'beach'` and `status = 'stayed'`, then group by city and a `CASE` for the period."
    - "`'before'` sorts after `'after'` alphabetically, so order the period descending."
review:
  kind: ai
  prompt: |
    The AI assistant drafted the slide: *"Goa's discount lifted nights sold by 9%. Rolling it out to all hotels should lift revenue by about 9%."* Your table says Goa's nights went from 2,055 to 2,239, and revenue from ₹122 lakh to ₹102 lakh. Kochi's nights fell 16% and revenue fell 14%. What's the honest reading?
  choices:
    - text: The discount failed completely, because revenue fell.
      why: Revenue fell in Kochi too, without any discount. The season explains most of that drop.
    - text: "It filled rooms (about 25 points better than Kochi) but earned nothing extra: revenue fell 16%, against 14% in Kochi. More guests, a bit less money, and more rooms to clean."
      correct: true
      why: |
        Compared with Kochi, the discount clearly brought guests. But 25% off each night ate the whole gain. Nights and revenue tell different stories, and the goal was revenue.
    - text: It worked, because 9% more nights is 9% more money.
      why: Only if the price had stayed the same. Each night now earns 23% less.
  takeaway: |
    A discount almost always sells more. The question is whether it earns more.
memo:
  prompt: |
    Write to Aditi, who is proud of this campaign. Should it be rolled out?
  rubric:
    - Gives credit for what worked, with a number.
    - Shows that revenue did not improve compared with Kochi.
    - Says no to a full roll-out, with the reason.
    - Proposes a smaller, smarter test.
    - Mentions an assumption (Goa and Kochi would have moved alike).
  sample: |
    **The discount filled rooms, but didn't earn us anything extra, so I wouldn't roll it out as it is.**

    - Nights in Goa: up 9%, while similar hotels in Kochi fell 16%. That's a real effect.
    - Revenue in Goa: down 16%. Kochi: down 14%, with no discount.

    So we got more guests, more cleaning and more breakfasts, for about the same money.

    **What could make it work:** offer it only on the nights that are usually empty, Sunday to Thursday, and try 10% instead of 25%. We could test that in one Goa hotel for four weeks and keep the other as it is.

    This assumes Goa and Kochi normally move together from March to June. I'd like to check last year before we put it on a slide.
---
Both cities have two beach hotels with 34 rooms in total, and both periods have 91 days, so nights and revenue can be compared directly.
