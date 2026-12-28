---
title: Shimla's prices are up 34%
from: { name: Rhea D'Souza, role: Head of Revenue }
brief: |
  Shimla's manager is celebrating: the average rate went from ₹4,600 in January to ₹6,200 in June. He wants to use the same pricing in every hotel. Is it as good as it sounds?
frame:
  kind: frame
  prompt: |
    Which number tells you whether higher prices were good for the hotel?
  choices:
    - text: "**ADR**, the average rate per room sold"
      why: It ignores the rooms that stayed empty because of the price. Sell a single room for ₹20,000 and ADR looks fantastic.
    - text: "**Occupancy**, the share of rooms sold"
      why: It ignores the price. Give rooms away and it's 100%.
    - text: "**RevPAR**, revenue per available room: it includes both the price and the empty rooms"
      correct: true
      why: |
        RevPAR = ADR × occupancy. It only rises if the extra price is worth more than the guests who went elsewhere.
  takeaway: |
    When two numbers pull against each other, look for the one that contains both.
task:
  prompt: |
    For the Shimla hotels, per check-in month, completed stays only: room-nights sold, ADR, and RevPAR, both rounded to whole rupees. The two hotels have 36 rooms together, every night. Order by month.

    Columns: `month` (first day of the month, as a date), `room_nights`, `adr`, `revpar`.
  solution: |
    WITH m AS (
      SELECT date_trunc('month', b.check_in)::date AS month,
             sum(b.nights) AS room_nights,
             sum(b.nights * b.rate) AS revenue
      FROM bookings b
      JOIN hotels h ON h.id = b.hotel_id
      WHERE h.city = 'Shimla' AND b.status = 'stayed'
      GROUP BY 1
    )
    SELECT month, room_nights,
           round(revenue / room_nights) AS adr,
           round(revenue / (36 * ((month + interval '1 month')::date - month))) AS revpar
    FROM m
    ORDER BY month;
  ordered: true
  hints:
    - "First a CTE with room-nights and revenue per month."
    - "Days in a month: `(month + interval '1 month')::date - month`."
    - "ADR divides by rooms **sold**, RevPAR by rooms **available** (36 × days)."
review:
  kind: ai
  prompt: |
    The AI assistant recommends: *"Shimla's rate rose 34%. Applying the same increase to all 11 hotels would raise revenue by about 34%."* Your table shows room-nights falling from 788 to 570, and RevPAR going from ₹3,263 to ₹3,272. What's the flaw?
  choices:
    - text: The increase should be calculated from February.
      why: The starting month changes the percentage slightly. The logic is broken either way.
    - text: "It assumes that nobody leaves when prices rise. In Shimla, fewer rooms were sold and revenue per available room didn't move."
      correct: true
      why: |
        The higher price and the emptier rooms cancelled each other out. Multiplying today's sales by a higher price only works if demand doesn't react.
    - text: Shimla's hotels are too small to learn from.
      why: Six months for 36 rooms is over 3,900 room-nights. The question is what was measured, not how much.
  takeaway: |
    Price and quantity move together. Never change one in a forecast and hold the other still without saying so.
memo:
  prompt: |
    Write a short answer to Rhea that she could forward to Shimla's manager.
  rubric:
    - Says that RevPAR stayed flat, with the numbers.
    - Is fair about a benefit (the same money with fewer guests may mean lower costs).
    - Points out that season and price changed together, so the cause isn't certain.
    - Recommends against copying it everywhere, and suggests a test.
  sample: |
    **The rate rose 34%, and we earned the same.** Revenue per available room was ₹3,263 in January and ₹3,272 in June, because we sold 570 room-nights instead of 788.

    **It isn't bad news.** The same money from fewer guests can mean less cleaning and lower costs. I'd like to see Shimla's costs before we decide.

    **But I wouldn't copy it elsewhere.** The season changed at the same time as the price, so we don't know how many guests we lost to each. Let's raise prices by 10% in one Bengaluru hotel for six weeks, keep the others as they are, and compare RevPAR.
---
RevPAR = ADR × occupancy. If one goes up by as much as the other goes down, nothing has changed for the owner.
