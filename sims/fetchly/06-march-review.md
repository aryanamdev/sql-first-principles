---
title: March business review numbers
from: { name: Priya Raman, role: Head of Analytics }
brief: |
  Can you pull March's headline numbers for the business review? Orders, GMV, average order value. The CEO will quote these, so be careful.
frame:
  kind: frame
  prompt: |
    Which orders belong in **GMV** (gross merchandise value) for the review?
  choices:
    - text: All orders placed in March
      why: Cancelled orders never turned into sales. Including them inflates every headline number.
    - text: "**Delivered** orders placed in March (India time), item value before refunds"
      correct: true
      why: |
        GMV is the value of goods actually sold. Refunds are reported as their own line so both stay visible.
    - text: Delivered orders minus refunds
      why: That's closer to net revenue. Useful, but mixing it into "GMV" makes the number incomparable with last quarter's.
  takeaway: |
    Headline metrics need **fixed definitions**. Write the definition next to the number.
task:
  prompt: |
    For delivered orders placed in March 2024 (India time): number of orders, GMV (sum of `item_total`), and average order value (2 decimals).

    Columns: `orders`, `gmv`, `aov`.
  solution: |
    SELECT count(*) AS orders, sum(item_total) AS gmv, round(avg(item_total), 2) AS aov
    FROM orders
    WHERE status = 'delivered'
      AND placed_at AT TIME ZONE 'Asia/Kolkata' >= '2024-03-01'
      AND placed_at AT TIME ZONE 'Asia/Kolkata' <  '2024-04-01';
  hints:
    - "Only `status = 'delivered'`."
    - "Use a half-open range on India time: `>= '2024-03-01' AND < '2024-04-01'`."
review:
  kind: ai
  prompt: |
    The AI assistant's numbers were higher than yours. The CEO likes them better. Which one goes in the deck?
  sql: |
    SELECT count(*) AS orders, sum(item_total) AS gmv, round(avg(item_total), 2) AS aov
    FROM orders
    WHERE placed_at >= '2024-03-01' AND placed_at < '2024-04-01';
  choices:
    - text: The AI's, since it's the bigger, more optimistic figure.
      why: The deck isn't marketing. A number the CEO quotes must survive the CFO's check.
    - text: "Yours. The AI's query **includes cancelled orders** and uses **UTC** month boundaries, so it counts sales that never happened and shifts the month by 5½ hours."
      correct: true
      why: |
        Two silent definition errors. Each looks small; together they overstate GMV and can't be reconciled with finance.
    - text: Average the two.
      why: Averaging a right and a wrong number gives a number that is simply wrong.
  takeaway: |
    When two numbers disagree, **find out why** before choosing. The difference is usually a definition.
memo:
  prompt: |
    Write the three headline numbers for the deck, each with a one-line definition.
  rubric:
    - Gives orders, GMV and AOV.
    - Defines each in one line (delivered only, India time, before refunds).
    - Points to where refunds and cancellations are reported.
  sample: |
    **March 2024 (India time, delivered orders only)**

    - **Orders:** 2,144
    - **GMV:** ₹15,14,613 (item value of delivered orders, before refunds)
    - **AOV:** ₹706.44

    Cancelled orders are excluded; refunds are reported separately in the finance section.
---
`item_total` is the value of the items in the order. Delivery fees and refunds are separate.
