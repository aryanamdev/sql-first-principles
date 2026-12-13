---
title: Did the FIRST50 coupon bring customers who stay?
from: { name: Kavya Nair, role: Growth Marketing Manager }
brief: |
  We gave ₹50 off the first order to everyone who signed up in February (FIRST50). Signups went way up! Can you confirm it worked so I can ask for budget to run it again?
frame:
  kind: frame
  prompt: |
    Kavya wants to know if FIRST50 "worked". What's the fairest test of whether it brought customers who **stay**?
  choices:
    - text: Count February signups vs January signups.
      why: That shows the coupon brought **more** people. It says nothing about whether they stayed.
    - text: "Compare the share who placed a **second order within 30 days** of their first, for February signups (coupon) vs January signups (no coupon), giving every customer a full 30 days."
      correct: true
      why: |
        Same yardstick, same window, a comparable group without the coupon. It separates "came for ₹50" from "became a customer".
    - text: Compare FIRST50 users with all existing customers.
      why: Existing customers already stuck around for months; they'll always look more loyal. That's survivorship bias.
  takeaway: |
    "Did it work?" needs a **comparison group** and an **equal window** for everyone.
task:
  prompt: |
    For customers who signed up in January 2024 and February 2024 (India time) and placed at least one order: what share placed a **second order within 30 days of their first**? Only include customers whose first order was at least 30 days before 1 April 2024, so everyone gets a full window.

    Columns: `cohort` (first day of signup month, as a date), `customers`, `repeat_pct` (percentage, 1 decimal), oldest first.
  solution: |
    WITH firsts AS (
      SELECT c.id, date_trunc('month', c.signed_up_at AT TIME ZONE 'Asia/Kolkata')::date AS cohort, min(o.placed_at) AS first_at
      FROM customers c JOIN orders o ON o.customer_id = c.id
      WHERE c.signed_up_at AT TIME ZONE 'Asia/Kolkata' >= '2024-01-01'
        AND c.signed_up_at AT TIME ZONE 'Asia/Kolkata' <  '2024-03-01'
      GROUP BY c.id, 2
      HAVING min(o.placed_at) <= timestamptz '2024-04-01 00:00+05:30' - interval '30 days'
    )
    SELECT cohort, count(*) AS customers,
           round(100.0 * count(*) FILTER (WHERE EXISTS (
             SELECT 1 FROM orders o WHERE o.customer_id = f.id AND o.placed_at > f.first_at AND o.placed_at <= f.first_at + interval '30 days'
           )) / count(*), 1) AS repeat_pct
    FROM firsts f
    GROUP BY cohort
    ORDER BY cohort;
  ordered: true
  hints:
    - "Stage 1 (a CTE): one row per customer with their signup month and first order time."
    - "Keep only customers whose first order is on or before 1 April minus 30 days (HAVING on min(placed_at))."
    - "Stage 2: per cohort, the share with another order in (first_at, first_at + 30 days]. EXISTS works well."
review:
  kind: ai
  prompt: |
    The AI assistant compared **average orders per customer**: January signups 4.5, February signups 2.6. It concluded: *"FIRST50 attracted low-quality customers. Stop the campaign."*
  sql: |
    SELECT date_trunc('month', c.signed_up_at AT TIME ZONE 'Asia/Kolkata')::date AS cohort,
           round(count(o.id)::numeric / count(DISTINCT c.id), 1) AS orders_per_customer
    FROM customers c JOIN orders o ON o.customer_id = c.id
    WHERE c.signed_up_at AT TIME ZONE 'Asia/Kolkata' >= '2024-01-01' AND c.signed_up_at AT TIME ZONE 'Asia/Kolkata' < '2024-03-01'
    GROUP BY 1 ORDER BY 1;
  choices:
    - text: count(o.id) should be count(*).
      why: With an inner join they're identical here.
    - text: "January signups had about **three months** to place orders; February signups had about two. The comparison is rigged by **unequal time**, not by customer quality."
      correct: true
      why: |
        Lifetime counts grow with time. Compare a fixed window (orders in the first 30 days) and the gap shrinks to what's actually different.
    - text: It should exclude cancelled orders.
      why: Worth considering, but it affects both cohorts alike and doesn't explain the gap.
  takeaway: |
    Cohorts must be measured over the **same length of time**. Otherwise older always looks better.
memo:
  prompt: |
    Write Kavya an honest answer she can take to her budget meeting.
  rubric:
    - Separates "brought more signups" from "brought customers who stay".
    - Gives both cohorts' repeat rates with the window used.
    - Is honest if the result isn't what she hoped.
    - Proposes a next experiment.
  sample: |
    **FIRST50 brought volume, and most of it stayed, slightly less than organic signups.** 301 February signups ordered vs 117 in January. Within 30 days of their first order, 78.3% of February's customers ordered again vs 85.1% of January's (same 30-day window for everyone).

    **Don't use the AI's "stop the campaign":** its 4.5 vs 2.6 orders per customer compares three months against two.

    **Why the small gap:** a ₹50 discount pulls in some deal-seekers. Net, the campaign added far more repeat customers than it lost in rate.

    **Next:** rerun it as ₹50 off the **second** order (rewarding the habit, not the first click), with a random half of signups as a control group.
---
`orders.coupon_code` is FIRST50 on the first order of customers who signed up in February.
