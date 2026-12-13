---
title: What does a typical kirana payment look like?
from: { name: Ishaan Verma, role: Product Manager }
brief: |
  We're adding quick-pay amount buttons to the kirana checkout. What's a typical payment amount there, so the default button makes sense?
frame:
  kind: frame
  prompt: |
    Kirana stores take everyday payments, plus the occasional wholesale order 100× bigger. Which number is "typical"?
  choices:
    - text: The average (mean) payment amount
      why: A handful of huge wholesale payments drag the mean far above what most customers pay.
    - text: "The **median**: half of payments are below it, half above"
      correct: true
      why: |
        The median ignores how extreme the outliers are. For skewed amounts (money, time, sizes) it's what "typical" means.
    - text: The most expensive product in the store
      why: That's a maximum, not a typical value.
  takeaway: |
    For skewed data, "typical" means **median**, not mean.
task:
  prompt: |
    For successful payments, per merchant category: the number of payments, the average amount, and the median amount (both rounded to 2 decimals). Sorted by category.

    Columns: `category`, `payments`, `avg_amount`, `median_amount`.
  solution: |
    SELECT m.category, count(*) AS payments,
           round(avg(p.amount), 2) AS avg_amount,
           round(percentile_cont(0.5) WITHIN GROUP (ORDER BY p.amount)::numeric, 2) AS median_amount
    FROM payments p
    JOIN merchants m ON m.id = p.merchant_id
    WHERE p.status = 'success'
    GROUP BY m.category
    ORDER BY m.category;
  ordered: true
  hints:
    - "The median in Postgres: `percentile_cont(0.5) WITHIN GROUP (ORDER BY amount)`."
    - "It returns double precision; cast to numeric before round(…, 2)."
review:
  kind: ai
  prompt: |
    The AI assistant recommends a default quick-pay button of **₹1,900** for kirana stores, "based on the average payment of ₹1,875".
  sql: |
    SELECT round(avg(p.amount), 2) AS avg_amount
    FROM payments p JOIN merchants m ON m.id = p.merchant_id
    WHERE p.status = 'success' AND m.category = 'Kirana';
  choices:
    - text: The average is right; just round it to ₹2,000.
      why: Rounding doesn't fix a number that represents almost no real customer.
    - text: "The average is inflated by a few **wholesale payments**. The median kirana payment is about **₹500**: a ₹1,900 default would be wrong for most customers."
      correct: true
      sql: |
        SELECT round(percentile_cont(0.5) WITHIN GROUP (ORDER BY p.amount)::numeric, 2) AS median_amount
        FROM payments p JOIN merchants m ON m.id = p.merchant_id
        WHERE p.status = 'success' AND m.category = 'Kirana';
      rows: 1
      why: |
        In skewed data the mean can sit where almost nobody is. A default most people have to change is worse than no default.
    - text: It should include failed payments.
      why: Failed attempts would add duplicates of the same amounts; it doesn't fix the skew.
  takeaway: |
    Before using an average, ask: **is the data skewed?** If so, use the median (and look at the spread).
memo:
  prompt: |
    Recommend the quick-pay buttons to Ishaan.
  rubric:
    - Gives the median and explains why not the mean.
    - Recommends specific button amounts.
    - Mentions the wholesale outliers and how to handle them.
  sample: |
    **Typical kirana payment: about ₹500 (median ₹501.21).** The average is ₹1,875 only because about 1 in 80 payments is a wholesale order of ₹40,000 or more.

    **Suggested buttons:** ₹200, ₹500, ₹1,000, with "other amount" always visible.

    Wholesale buyers pay by typing the amount anyway; let's track them separately so they don't distort product decisions again.
---
`percentile_cont` is an ordered-set aggregate: `percentile_cont(0.5) WITHIN GROUP (ORDER BY …)`.
