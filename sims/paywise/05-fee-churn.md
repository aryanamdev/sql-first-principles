---
title: Did the fee rise drive merchants away?
from: { name: Sunita Menon, role: VP Sales }
brief: |
  We raised the standard plan fee on 15 Feb. My team says some shops went quiet, but payment volume is UP in March. So we're fine, right?
frame:
  kind: frame
  prompt: |
    What's the right way to see whether merchants left after the price change?
  choices:
    - text: Compare total payment value in March vs January.
      why: Value is dominated by a few big merchants (and in March, by one merchant's fraud spike). Twenty small shops can leave without moving it.
    - text: "Count **merchants**: of those active in January, the share with **no successful payment in March**, per plan."
      correct: true
      why: |
        Churn is about merchants, so count merchants. Splitting by plan gives a natural comparison: only the standard plan's price changed.
    - text: Ask the sales team which shops complained.
      why: Useful colour, but the shops that leave quietly are exactly the ones who never complain.
  takeaway: |
    Measure churn in **customers**, not money, and compare against a group the change **didn't touch**.
task:
  prompt: |
    Per plan: how many merchants had a successful payment in January 2024, how many of those had **no** successful payment in March 2024 (India time), and that share as a percentage (1 decimal).

    Columns: `plan`, `active_in_jan`, `churned`, `churn_pct`, sorted by plan.
  solution: |
    WITH a AS (
      SELECT m.id, m.plan,
             bool_or(p.created_at AT TIME ZONE 'Asia/Kolkata' <  '2024-02-01') AS jan,
             bool_or(p.created_at AT TIME ZONE 'Asia/Kolkata' >= '2024-03-01') AS mar
      FROM merchants m
      JOIN payments p ON p.merchant_id = m.id AND p.status = 'success'
      GROUP BY m.id, m.plan
    )
    SELECT plan,
           count(*) FILTER (WHERE jan) AS active_in_jan,
           count(*) FILTER (WHERE jan AND NOT mar) AS churned,
           round(100.0 * count(*) FILTER (WHERE jan AND NOT mar) / count(*) FILTER (WHERE jan), 1) AS churn_pct
    FROM a
    GROUP BY plan
    ORDER BY plan;
  ordered: true
  hints:
    - "Stage 1: one row per merchant, with two flags: active in January? active in March? (`bool_or` over successful payments)."
    - "Stage 2: per plan, count merchants active in January, and those also NOT active in March."
review:
  kind: ai
  prompt: |
    The AI assistant answered Sunita: *"No impact. Successful payment value grew from ₹1.41 crore in January to ₹1.87 crore in March."*
  sql: |
    SELECT date_trunc('month', created_at AT TIME ZONE 'Asia/Kolkata')::date AS month, sum(amount) AS value
    FROM payments WHERE status = 'success'
    GROUP BY 1 ORDER BY 1;
  rows: 3
  choices:
    - text: It should count attempts, not successful payments.
      why: Successful payments are the right base for value; the problem is using value at all.
    - text: "**Total value hides who left.** A third of standard-plan merchants stopped taking payments, but big merchants and March's fraud spike at GadgetHub pushed the total up."
      correct: true
      why: |
        Aggregates are dominated by the largest contributors. The merchants most sensitive to a fee rise are small ones, invisible in a rupee total. Count merchants.
    - text: The months should be compared in UTC.
      why: The time zone shifts a few hours at month edges; it can't explain a third of merchants leaving.
  takeaway: |
    A growing total can hide a **shrinking customer base**. Look at counts of customers before celebrating volume.
memo:
  prompt: |
    Answer Sunita honestly, with what to do next.
  rubric:
    - Answers the question in the first line.
    - Compares standard vs pro churn with numbers.
    - Explains why total volume didn't show it.
    - Recommends a next step for sales.
  sample: |
    **No, we're not fine: 15 of 43 standard-plan merchants (34.9%) active in January took no payments in March.** On the pro plan, whose price didn't change, 0 of 16 left.

    **Why volume is up anyway:** the total is driven by our largest merchants and a fraud spike at GadgetHub in March; the shops that left are small.

    **Next:** call the 15 merchants this week with a win-back offer (return to 1.50% for six months), and before the next price change, test it on a small group first.
---
Each merchant has one `plan`. Only the standard plan's price changed (see `pricing`).
