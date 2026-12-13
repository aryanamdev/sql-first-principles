---
title: Which dark store needs more riders?
from: { name: Vikram Sethi, role: VP Operations }
brief: |
  I have budget to hire riders for ONE store next month. Which one? Need it by tomorrow.
frame:
  kind: frame
  prompt: |
    Which number best tells you where one more rider helps most?
  choices:
    - text: Total orders per store in March
      why: A store with lots of orders and lots of riders may be fine. Volume alone ignores capacity.
    - text: "**Evening-peak orders per rider** in March (6 to 10 pm, India time)"
      correct: true
      why: |
        Riders are a capacity problem, and capacity breaks at the peak. Load per rider at the peak shows where the next rider makes a difference.
    - text: Average rider rating per store
      why: Quality matters, but it doesn't tell you where you're short of people.
  takeaway: |
    For capacity decisions, measure **load at the peak**, per unit of capacity.
task:
  prompt: |
    For March 2024 (India time), per store: number of riders, orders placed in the evening peak (hours 18 to 21, India time), and peak orders per rider (1 decimal). Busiest per rider first.

    Columns: `area`, `riders`, `peak_orders`, `orders_per_rider`.
  solution: |
    SELECT s.area,
           (SELECT count(*) FROM riders r WHERE r.store_id = s.id) AS riders,
           count(o.id) AS peak_orders,
           round(count(o.id)::numeric / (SELECT count(*) FROM riders r WHERE r.store_id = s.id), 1) AS orders_per_rider
    FROM dark_stores s
    JOIN orders o ON o.store_id = s.id
     AND o.placed_at AT TIME ZONE 'Asia/Kolkata' >= '2024-03-01'
     AND o.placed_at AT TIME ZONE 'Asia/Kolkata' <  '2024-04-01'
     AND extract(hour FROM o.placed_at AT TIME ZONE 'Asia/Kolkata') BETWEEN 18 AND 21
    GROUP BY s.id, s.area
    ORDER BY orders_per_rider DESC;
  ordered: true
  hints:
    - "Count riders and orders separately. Joining riders AND orders to the store multiplies them."
    - "A scalar subquery `(SELECT count(*) FROM riders r WHERE r.store_id = s.id)` gives riders per store without a fan-out."
    - "Peak hour: `extract(hour FROM placed_at AT TIME ZONE 'Asia/Kolkata') BETWEEN 18 AND 21`."
review:
  kind: ai
  prompt: |
    The AI assistant's query says every store has hundreds of riders, and the per-rider load is identical everywhere. What happened?
  sql: |
    SELECT s.area, count(r.id) AS riders, count(o.id) AS peak_orders
    FROM dark_stores s
    JOIN riders r ON r.store_id = s.id
    JOIN orders o ON o.store_id = s.id
     AND o.placed_at AT TIME ZONE 'Asia/Kolkata' >= '2024-03-01'
     AND extract(hour FROM o.placed_at AT TIME ZONE 'Asia/Kolkata') BETWEEN 18 AND 21
    GROUP BY s.area;
  choices:
    - text: The hour filter should be in WHERE.
      why: In an inner join, ON and WHERE filters behave the same.
    - text: "Joining **two** child tables to the store pairs every rider with every order, so both counts become riders × orders."
      correct: true
      why: |
        Fan-out again. `count(r.id)` and `count(o.id)` are the same product, so the ratio is meaningless. Count each child separately (subquery, or `count(DISTINCT …)`).
    - text: It needs ORDER BY.
      why: Sorting doesn't change wrong numbers.
  takeaway: |
    Two "many" tables joined to one parent multiply. **Count each one separately.**
memo:
  prompt: |
    Give Vikram the store, the evidence, and one risk.
  rubric:
    - Names one store.
    - Backs it with the per-rider peak number vs the others.
    - Connects to earlier findings if relevant (late deliveries).
    - Notes a risk or what to watch.
  sample: |
    **Hire for Goregaon.** In March it handled 22.2 peak-hour orders per rider, against 15.8 at the next busiest store (Saket) and about 5 at the other Mumbai stores.

    It is also the store behind March's late deliveries (90% late), so extra riders should improve both numbers.

    **Watch:** Goregaon's riders are all new. Pair the new hires with experienced riders from Andheri or Powai, which have spare capacity.
---
Riders are assigned to one store (`riders.store_id`).
