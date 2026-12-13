---
title: What did we earn in fees in February?
from: { name: Rakesh Gupta, role: Finance Manager }
brief: |
  Need February's fee revenue for the board pack, split by plan. Remember the standard plan price changed mid-month.
frame:
  kind: frame
  prompt: |
    Which payments earn a fee, and at what rate?
  choices:
    - text: Every payment attempt, at today's price.
      why: Failed attempts move no money and earn nothing; and the price changed in the middle of the month.
    - text: "**Successful** payments only, each at the rate **in effect on the day it was paid**."
      correct: true
      why: |
        Revenue follows money that moved, at the price agreed at that time. Payments before 15 Feb earn 1.50% on standard, after it 2.00%.
    - text: Successful payments at the average of the old and new price.
      why: An average misstates both halves of the month. Use the actual rate per payment.
  takeaway: |
    When prices change, join each event to the price **in force at that moment** (an "as of" lookup).
task:
  prompt: |
    Fee revenue for February 2024 (India time), per plan: the sum of `amount × mdr_bps / 10000` over successful payments, using the rate effective on the payment's date (India time). Round to 2 decimals.

    Columns: `plan`, `fee_revenue`, sorted by plan.
  solution: |
    SELECT m.plan, round(sum(p.amount * pr.mdr_bps / 10000.0), 2) AS fee_revenue
    FROM payments p
    JOIN merchants m ON m.id = p.merchant_id
    JOIN LATERAL (
      SELECT mdr_bps FROM pricing x
      WHERE x.plan = m.plan AND x.effective_from <= (p.created_at AT TIME ZONE 'Asia/Kolkata')::date
      ORDER BY x.effective_from DESC
      LIMIT 1
    ) pr ON true
    WHERE p.status = 'success'
      AND p.created_at AT TIME ZONE 'Asia/Kolkata' >= '2024-02-01'
      AND p.created_at AT TIME ZONE 'Asia/Kolkata' <  '2024-03-01'
    GROUP BY m.plan
    ORDER BY m.plan;
  ordered: true
  hints:
    - "For each payment you need the latest `pricing` row for its plan whose `effective_from` is on or before the payment date."
    - "A `JOIN LATERAL (… ORDER BY effective_from DESC LIMIT 1)` finds exactly that row."
    - "Divide by `10000.0` (with the .0) so basis points don't round away."
review:
  kind: ai
  prompt: |
    The AI assistant reported **₹2,56,449.54**, about ₹41,000 more than your total. Finance likes the bigger number. What's wrong with it?
  sql: |
    SELECT m.plan, round(sum(p.amount * pr.mdr_bps / 10000.0), 2) AS fee_revenue
    FROM payments p
    JOIN merchants m ON m.id = p.merchant_id
    JOIN pricing pr ON pr.plan = m.plan AND pr.effective_from = (SELECT max(effective_from) FROM pricing x WHERE x.plan = m.plan)
    WHERE p.created_at AT TIME ZONE 'Asia/Kolkata' >= '2024-02-01'
      AND p.created_at AT TIME ZONE 'Asia/Kolkata' <  '2024-03-01'
    GROUP BY m.plan ORDER BY m.plan;
  choices:
    - text: Nothing; more revenue is good news.
      why: Revenue that didn't happen will show up as a gap when finance reconciles with the bank.
    - text: "Two errors: it charges a fee on **failed attempts**, and it applies the **new 2.00% rate to the whole month**, including payments before 15 Feb."
      correct: true
      why: |
        Both inflate revenue. Failed payments move no money; and merchants were billed 1.50% until 14 Feb. Booking this would overstate revenue by about ₹41,000 and fail the audit.
    - text: It should use LEFT JOIN pricing.
      why: Every merchant has a plan with a price; the join type isn't the issue.
  takeaway: |
    Revenue is **successful events × the price at the time**. Check both before you sum.
memo:
  prompt: |
    Send Rakesh the numbers for the board pack, with the definition.
  rubric:
    - Gives fee revenue per plan and the total.
    - States which payments count and which rate applied.
    - Flags the AI's figure and why it's wrong.
  sample: |
    **February 2024 fee revenue: ₹2,15,066.21.** Standard plan ₹1,40,408.51, pro plan ₹74,657.70.

    *Definition:* fees on successful payments only, at the rate in effect on each payment's date (standard 1.50% until 14 Feb, 2.00% from 15 Feb; pro 1.20%).

    Please don't use the AI's ₹2,56,449.54: it charges fees on failed attempts and applies the new rate to the whole month.
---
`pricing` has one row per plan per price change (`effective_from`).
