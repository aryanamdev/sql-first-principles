---
title: Which city is our busiest?
from: { name: Farhan Qureshi, role: Expansion Lead }
free: true
brief: |
  I'm choosing where to open the next hotel and I want to go where we're already bursting. Which was our busiest city in May? Bengaluru, I assume?
frame:
  kind: frame
  prompt: |
    Farhan wants to know where we are "bursting". What should you measure?
  choices:
    - text: Number of bookings per city
      why: Bengaluru has 120 rooms and Goa 34. Of course it has more bookings. That measures how big we are there, not how full.
    - text: "**Occupancy**: room-nights sold ÷ room-nights available, per city"
      correct: true
      why: |
        "Bursting" means we run out of rooms. That's a share of capacity, so it needs a denominator: rooms × nights we could have sold.
    - text: Revenue per city
      why: It mixes size and price. A big, half-empty, expensive city could come first.
  takeaway: |
    "Busiest" is a rate in disguise. Ask: busy compared with what?
task:
  prompt: |
    For May 2024, per city: room-nights available, room-nights sold (completed stays, counted on the nights they covered) and occupancy in percent, rounded to 1 decimal. Highest occupancy first.

    Count a hotel's rooms only from the day it opened.

    Columns: `city`, `available`, `sold`, `occupancy_pct`.
  solution: |
    WITH available AS (
      SELECT h.city, sum(h.rooms) AS available
      FROM hotels h
      JOIN generate_series(date '2024-05-01', date '2024-05-31', interval '1 day') d ON d::date >= h.opened_on
      GROUP BY h.city
    ), sold AS (
      SELECT h.city, count(*) AS sold
      FROM bookings b
      JOIN hotels h ON h.id = b.hotel_id
      CROSS JOIN LATERAL generate_series(0, b.nights - 1) g
      WHERE b.status = 'stayed'
        AND b.check_in + g BETWEEN date '2024-05-01' AND date '2024-05-31'
      GROUP BY h.city
    )
    SELECT a.city, a.available, coalesce(s.sold, 0) AS sold,
           round(100.0 * coalesce(s.sold, 0) / a.available, 1) AS occupancy_pct
    FROM available a LEFT JOIN sold s ON s.city = a.city
    ORDER BY occupancy_pct DESC;
  ordered: true
  hints:
    - "Two separate numbers, two CTEs: available room-nights and sold room-nights. Join them at the end."
    - "Available: join `hotels` to a series of May's days, keeping only days on or after `opened_on`, then sum `rooms`."
    - "Sold: turn each stay into one row per night with `generate_series(0, nights - 1)`, then keep the nights that fall in May."
review:
  kind: ai
  prompt: |
    The AI assistant says: *"Udaipur is our weakest city, with only 32.6% occupancy in May. Avoid it."* It divided the nights sold by 50 rooms × 31 days. What's wrong?
  choices:
    - text: Nothing. Udaipur has 50 rooms.
      why: It has 50 rooms now. For half of May it had 20.
    - text: "Fateh Sagar's 30 rooms only opened on 16 May. Counting them for the whole month invents 450 room-nights nobody could have sold. The real figure is 45.9%."
      correct: true
      why: |
        20 rooms × 31 nights + 30 rooms × 16 nights = 1,100, not 1,550. Udaipur is still last, but 46% with a hotel in its first two weeks is a very different story from 33%.
    - text: May is low season, so occupancy can't be compared.
      why: The season affects how you read the number, not how it's calculated. All cities are measured in the same month.
  takeaway: |
    Check the denominator as carefully as the numerator. Who or what was really available to be counted?
memo:
  prompt: |
    Tell Farhan which city is busiest, and what that does and doesn't mean for a new hotel.
  rubric:
    - Names Goa, with its occupancy, and corrects the Bengaluru assumption kindly.
    - Explains occupancy in plain words.
    - Mentions that Goa had a 25% discount running, so its rooms were fuller partly because they were cheaper.
    - Suggests a next step before choosing.
  sample: |
    **Goa was our fullest city in May: 74% of its rooms were sold, against 55% in Bengaluru.** Bengaluru has the most bookings because it has the most rooms (120, against 34 in Goa).

    **One caution:** Goa has had a 25% discount since 1 April. Full rooms at a lower price aren't the same as people being turned away.

    Before choosing, I'd like to look at January to March, when there was no discount, and at how many nights each city was completely sold out. I can have that by Thursday.
---
A stay that checks in on 30 April for 3 nights uses rooms on 30 April, 1 May and 2 May. Only the last two count for May.
