---
title: Are deliveries getting slower?
from: { name: Vikram Sethi, role: VP Operations }
free: true
brief: |
  Hey! Customers on Twitter say we're slower lately and the board meeting is Friday. Are we actually getting slower? Need a straight answer.
frame:
  kind: frame
  prompt: |
    "Slower" can be measured many ways. Fetchly promises delivery in **10 minutes**. Which measure answers Vikram's question best?
  choices:
    - text: Average delivery time per month
      why: |
        An average hides the customers who waited 18 minutes behind many who waited 6. People tweet about the late ones, and the promise is broken by the tail, not the mean.
    - text: "Share of delivered orders that arrived **after the promised time**, per month"
      correct: true
      why: |
        It matches what the customer experiences (was the promise kept?) and what ops can act on. It is also easy for a board to read: "1 in 10" vs "1 in 5".
    - text: Number of complaints on Twitter
      why: Loud, biased and not linked to orders. Useful as a signal to investigate, not as the measure.
    - text: Number of riders on shift
      why: That's a possible cause, not the outcome Vikram is asking about.
  takeaway: |
    Define the metric by **the promise the business makes** and what the customer feels. Averages hide tails.
task:
  prompt: |
    For each month of 2024 (India time), what share of delivered orders arrived after their promised time? Skip deliveries with no recorded drop-off.

    Columns: `month` (first day of the month, as a date) and `late_pct` (a percentage rounded to 1 decimal), oldest month first.
  solution: |
    SELECT date_trunc('month', o.placed_at AT TIME ZONE 'Asia/Kolkata')::date AS month,
           round(100.0 * count(*) FILTER (WHERE d.delivered_at > o.placed_at + o.promised_mins * interval '1 minute') / count(*), 1) AS late_pct
    FROM orders o
    JOIN deliveries d ON d.order_id = o.id
    WHERE d.delivered_at IS NOT NULL
    GROUP BY 1
    ORDER BY 1;
  ordered: true
  hints:
    - "Late means `delivered_at > placed_at + promised_mins minutes`. Join orders to deliveries."
    - "Bucket by `date_trunc('month', placed_at AT TIME ZONE 'Asia/Kolkata')`, then `count(*) FILTER (WHERE late)` over `count(*)`."
    - "Multiply by `100.0` before dividing, or integer division gives 0."
review:
  kind: ai
  prompt: |
    The AI assistant broke it down by city and wrote: *"Mumbai's late rate jumped in March. Recommend hiring more riders across all Mumbai stores."* Its query:
  sql: |
    SELECT s.city, date_trunc('month', o.placed_at AT TIME ZONE 'Asia/Kolkata')::date AS month,
           round(100.0 * count(*) FILTER (WHERE d.delivered_at > o.placed_at + o.promised_mins * interval '1 minute') / count(*), 1) AS late_pct
    FROM orders o JOIN deliveries d ON d.order_id = o.id JOIN dark_stores s ON s.id = o.store_id
    WHERE d.delivered_at IS NOT NULL
    GROUP BY 1, 2 ORDER BY 1, 2;
  choices:
    - text: The query should use LEFT JOIN instead of JOIN.
      why: Only delivered orders can be late or on time; the inner join is right here.
    - text: "City is the **wrong level**. Break Mumbai down by store: the jump is almost entirely the new **Goregaon** store; the other Mumbai stores held steady or improved."
      correct: true
      sql: |
        SELECT s.area, round(100.0 * count(*) FILTER (WHERE d.delivered_at > o.placed_at + o.promised_mins * interval '1 minute') / count(*), 1) AS late_pct_march
        FROM orders o JOIN deliveries d ON d.order_id = o.id JOIN dark_stores s ON s.id = o.store_id
        WHERE d.delivered_at IS NOT NULL AND s.city = 'Mumbai' AND o.placed_at AT TIME ZONE 'Asia/Kolkata' >= '2024-03-01'
        GROUP BY 1 ORDER BY 2 DESC;
      rows: 4
      why: |
        Hiring riders "across all Mumbai stores" would spend money in three stores that don't need it. The problem is one new store with new riders. Always drill down one level before recommending spend.
    - text: The percentages are rounded, so the jump might not be real.
      why: Rounding to 1 decimal can't create a jump of this size.
  takeaway: |
    Before acting on a trend, **drill down one level** (city → store, month → week). An aggregate can blame a whole group for one member.
memo:
  prompt: |
    Write Vikram a short memo he can take into the board meeting. Lead with the answer.
  rubric:
    - The first line answers the question (yes/no, with the number).
    - Says how "late" was measured.
    - Says where the problem is (which store), not just that it exists.
    - Recommends a specific action.
    - Mentions one caveat about the data.
  sample: |
    **Answer:** Yes, overall. In March, 20.9% of deliveries were late vs 10.9% in February. But it is one store, not the company.

    **How I measured it:** share of delivered orders that arrived after the promised 10 minutes, by month, India time.

    **Where:** the new Goregaon store (opened 1 March) was late on 90% of orders. Without Goregaon, March was 7.6% late, better than February. Bangalore improved.

    **Recommendation:** fix Goregaon first: its riders are all new and its routes are longer. Pair new riders with experienced ones and review its delivery radius. No company-wide hiring needed.

    **Caveat:** about 1 in 60 deliveries had no drop-off time synced and were left out.
---
The tables you need: `orders` (placed_at, promised_mins), `deliveries` (delivered_at), and `dark_stores` if you want to drill down.
