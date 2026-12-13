---
title: What's our payment success rate?
from: { name: Meera Shah, role: CEO }
free: true
brief: |
  Investors keep asking for our payment success rate. What number do I put in the deck for Jan to Mar? Make sure it's defensible.
frame:
  kind: frame
  prompt: |
    "Success rate" can be counted per **attempt** or per **checkout** (a customer trying to pay, including retries). Which should go in front of investors as the success rate?
  choices:
    - text: Per attempt; it's what the payment logs show.
      why: Useful for engineers (how often a single call works), but a customer who retries once and pays is a success, not a failure.
    - text: "Per **checkout**: the share of customers who eventually paid. And say so in the footnote."
      correct: true
      why: |
        It measures what merchants and investors care about: did the customer manage to pay? Both numbers are honest; the label is what makes it defensible.
    - text: Whichever is higher.
      why: Investors' analysts will recompute it. Choose by meaning, and label it.
  takeaway: |
    Pick the **unit** the question is about (customers, not log lines), then label the number with it.
task:
  prompt: |
    For each month (India time, by when the checkout started): number of checkouts and the share that ended with a successful payment, as a percentage with 2 decimals.

    Columns: `month` (first day of the month, as a date), `checkouts`, `success_pct`, oldest first.
  solution: |
    WITH c AS (
      SELECT checkout_id, min(created_at) AS started_at, bool_or(status = 'success') AS paid
      FROM payments
      GROUP BY checkout_id
    )
    SELECT date_trunc('month', started_at AT TIME ZONE 'Asia/Kolkata')::date AS month,
           count(*) AS checkouts,
           round(100.0 * count(*) FILTER (WHERE paid) / count(*), 2) AS success_pct
    FROM c
    GROUP BY 1
    ORDER BY 1;
  ordered: true
  hints:
    - "Stage 1: one row per checkout (GROUP BY checkout_id). Did any attempt succeed? `bool_or(status = 'success')`."
    - "Stage 2: group those checkouts by the month they started."
review:
  kind: ai
  prompt: |
    The AI assistant wrote this to get "the share of customers who paid" and reported about 91% for February. What's wrong?
  sql: |
    SELECT round(100.0 * count(DISTINCT checkout_id) FILTER (WHERE status = 'success') / count(*), 2) AS customers_paid_pct
    FROM payments
    WHERE created_at AT TIME ZONE 'Asia/Kolkata' >= '2024-02-01'
      AND created_at AT TIME ZONE 'Asia/Kolkata' <  '2024-03-01';
  choices:
    - text: "The numerator counts **checkouts**, but `count(*)` counts **attempts**, so every retry adds a 'customer' to the bottom of the fraction."
      correct: true
      why: |
        Mixed grain. The top is per checkout, the bottom is per attempt, so the result is neither. February's real checkout success rate is 95.43%. Always make the top and bottom of a rate count the same thing.
    - text: DISTINCT shouldn't be used with FILTER.
      why: It's valid SQL; the problem is what's being divided by what.
    - text: February has fewer days, so the rate is lower.
      why: A rate is already normalised for volume; the month's length doesn't matter.
  takeaway: |
    In a rate, the numerator and denominator must count the **same unit**.
memo:
  prompt: |
    Give Meera the number for the deck and a one-line footnote.
  rubric:
    - Gives a number per month (or for the quarter) with the unit named.
    - Explains attempts vs checkouts in one sentence.
    - Offers the attempt-level number for technical questions.
  sample: |
    **Payment success rate (Jan to Mar 2024): 95 to 96% of checkouts.** January 96.11%, February 95.43%, March 96.22%.

    *Footnote:* share of customer checkouts that ended in a successful payment, including automatic and manual retries.

    If investors ask about single attempts: about 91 to 93% of individual payment attempts succeed; retries recover most of the rest. February dipped because of a partner bank outage on 20 Feb.
---
`payments` has one row per attempt. `checkout_id` groups the attempts of one customer trying to pay.
