---
title: What did refunds cost us in February?
from: { name: Ananya Iyer, role: Finance Controller }
free: true
brief: |
  Closing February's books. How much did we refund customers last month? And how many orders was that?
frame:
  kind: frame
  prompt: |
    An order placed on 29 February can be refunded on 2 March. For finance's **February** number, which date decides the month?
  choices:
    - text: The date the order was placed
      why: That answers "how much did February's orders eventually cost us", a different question, and it keeps changing as late refunds arrive.
    - text: "The date the refund was **issued** (`created_at`), in India time"
      correct: true
      why: |
        Books record money when it moves. A refund issued in February belongs to February's accounts, whichever month the order came from.
    - text: Whichever date gives the smaller number
      why: Picking definitions by the answer they give is how reports lose trust.
  takeaway: |
    "Which month?" needs **which date**. Finance counts money when it moves.
task:
  prompt: |
    Total refunded in February 2024 (India time, by the date the refund was issued), and how many distinct orders received a refund.

    Columns: `refund_total`, `orders_refunded`.
  solution: |
    SELECT sum(amount) AS refund_total, count(DISTINCT order_id) AS orders_refunded
    FROM refunds
    WHERE created_at AT TIME ZONE 'Asia/Kolkata' >= '2024-02-01'
      AND created_at AT TIME ZONE 'Asia/Kolkata' <  '2024-03-01';
  hints:
    - "Everything you need is in `refunds`. No join required."
    - "One order can have several refund rows, so count `DISTINCT order_id`."
review:
  kind: ai
  prompt: |
    The AI assistant reported **₹61,415.65** of February refunds with this query. Finance is about to book it. What's wrong?
  sql: |
    SELECT sum(r.amount)
    FROM refunds r
    JOIN order_items i ON i.order_id = r.order_id
    WHERE r.created_at AT TIME ZONE 'Asia/Kolkata' >= '2024-02-01'
      AND r.created_at AT TIME ZONE 'Asia/Kolkata' <  '2024-03-01';
  choices:
    - text: The time zone conversion is wrong.
      why: The conversion matches the correct query; the difference is far too large to be a few hours at the month's edge.
    - text: "Joining `order_items` **repeats every refund once per item** in the order, so each refund is summed 3 to 4 times."
      correct: true
      sql: |
        SELECT sum(amount) FROM refunds
        WHERE created_at AT TIME ZONE 'Asia/Kolkata' >= '2024-02-01'
          AND created_at AT TIME ZONE 'Asia/Kolkata' <  '2024-03-01';
      why: |
        Fan-out. The join adds nothing the question needs, and it quadruples the total. Booking it would overstate refunds by about ₹46,000.
    - text: sum() ignores refunds with NULL amounts.
      why: amount is NOT NULL in this table, and ignoring NULLs would make the total smaller, not bigger.
  takeaway: |
    Every join must **earn its place**. A join to a "many" table multiplies whatever you sum.
memo:
  prompt: |
    Write Ananya a two-line note she can paste into the month-end pack.
  rubric:
    - States the total and the number of orders.
    - Says which date defined "February".
    - Flags that the AI's figure was wrong, and why, in one sentence.
  sample: |
    February 2024 refunds: **₹15,229.80** across **149 orders**, counted by the date each refund was issued (India time).

    Note: the AI assistant's ₹61,415.65 double-counts refunds by joining to order items; please don't use it.
---
`refunds` has one row per refund payment. Some orders have two rows (for example a missing item, then a damaged item).
