---
title: Which merchant should Risk review first?
from: { name: Farhan Qureshi, role: Head of Risk }
brief: |
  Our bank partner says chargebacks went up in March. I can review one merchant properly this week. Who?
frame:
  kind: frame
  prompt: |
    How should you rank merchants for a chargeback review?
  choices:
    - text: By number of chargebacks
      why: Big merchants get more chargebacks simply because they have more payments. Counts rank by size, not by risk.
    - text: "By **chargeback rate** (chargebacks ÷ successful payments), only for merchants with **enough payments** to trust the rate"
      correct: true
      why: |
        A rate removes size. A minimum volume stops a merchant with 2 payments and 1 dispute from topping the list at 50% on pure chance.
    - text: By total payment value
      why: That's volume again, not risk.
  takeaway: |
    Rank by **rate**, and require a **minimum sample** before trusting a rate.
task:
  prompt: |
    For successful payments made in March 2024 (India time): per merchant, the number of payments, the number that got a chargeback, and the chargeback rate (percentage, 2 decimals). Only merchants with **at least 30** such payments. Top 5 by rate (ties by name).

    Columns: `name`, `payments`, `chargebacks`, `chargeback_pct`.
  solution: |
    SELECT m.name, count(*) AS payments, count(cb.id) AS chargebacks,
           round(100.0 * count(cb.id) / count(*), 2) AS chargeback_pct
    FROM payments p
    JOIN merchants m ON m.id = p.merchant_id
    LEFT JOIN chargebacks cb ON cb.payment_id = p.id
    WHERE p.status = 'success'
      AND p.created_at AT TIME ZONE 'Asia/Kolkata' >= '2024-03-01'
      AND p.created_at AT TIME ZONE 'Asia/Kolkata' <  '2024-04-01'
    GROUP BY m.id, m.name
    HAVING count(*) >= 30
    ORDER BY chargeback_pct DESC, m.name
    LIMIT 5;
  ordered: true
  hints:
    - "LEFT JOIN chargebacks so payments without a chargeback still count in the denominator."
    - "A minimum number of payments is a condition on a group: HAVING count(*) >= 30."
review:
  kind: ai
  prompt: |
    The AI assistant's ranking puts **Urban Threads** first at 100% and recommends suspending it today. What did it miss?
  sql: |
    SELECT m.name, round(100.0 * count(cb.id) / count(*), 2) AS chargeback_pct
    FROM payments p JOIN merchants m ON m.id = p.merchant_id
    LEFT JOIN chargebacks cb ON cb.payment_id = p.id
    WHERE p.status = 'success' AND p.created_at AT TIME ZONE 'Asia/Kolkata' >= '2024-03-01'
    GROUP BY m.id, m.name
    ORDER BY 2 DESC
    LIMIT 5;
  choices:
    - text: The LEFT JOIN should be an INNER JOIN.
      why: Then only charged-back payments would remain and every merchant would show 100%.
    - text: "Urban Threads joined on 28 March and has **two payments**. Two out of two is 100% but tells you almost nothing. With a minimum volume, **GadgetHub** stands out: 49 chargebacks on 106 payments."
      correct: true
      why: |
        Small samples produce extreme rates. Suspending a new merchant for two disputes is unfair and misses the real problem: a fraud ring of brand-new payer accounts at GadgetHub.
    - text: It should rank by chargeback amount.
      why: Amount ranks big-ticket merchants first, not risky ones.
  takeaway: |
    Extreme rates on tiny samples are noise. **Set a minimum volume** before ranking.
memo:
  prompt: |
    Tell Farhan which merchant to review, the evidence, and what to look at first.
  rubric:
    - Names one merchant with its rate and volume.
    - Explains why the AI's pick isn't the right one.
    - Points to a pattern worth checking (who the payers are, when they paid).
    - Proposes a protective action.
  sample: |
    **Review GadgetHub Electronics first.** In March, 49 of its 106 successful payments (46.2%) got a chargeback. The next merchant with real volume is at 2.1%.

    **Not Urban Threads:** it joined on 28 March and has only two payments. Keep watching it, but there's no evidence yet.

    **What to check at GadgetHub:** most disputed payments are large (₹24k to ₹68k) and come from payer accounts created hours before paying. That looks like a fraud ring, not a bad merchant.

    **Action:** hold settlements for GadgetHub payments from accounts younger than 7 days, and add that rule for electronics merchants.
---
`chargebacks.payment_id` points at the disputed payment.
