---
name: Stayloop
tagline: Eleven small hotels in Bengaluru, Goa, Kochi, Shimla and Udaipur. Every empty room tonight is money that never comes back.
industry: Travel, hotel bookings
dataset: hotels
role: Revenue Analyst
manager: { name: Rhea D'Souza, role: Head of Revenue }
---
Welcome to Stayloop. You're joining as a **Revenue Analyst**, on my team.

A hotel is a strange shop. We have the same number of rooms to sell every night, and a room that stays empty tonight can't be sold tomorrow. So "how many bookings?" is rarely the right question. "How full were we, and what did each room earn?" usually is.

What you need to know about our data:

- `bookings` has one row per booking of **one room**. `rate` is the price **per night**, after any discount, so a booking is worth `nights * rate`.
- Only `status = 'stayed'` earns money. `cancelled` and `no_show` earn nothing in this data.
- A stay covers the nights from `check_in` to `check_in + nights - 1`. A stay can start in one month and end in the next.
- `flexible` bookings can be cancelled for free. Non-refundable ones are a little cheaper.
- `channels` holds the commission we pay on completed stays. Agents are expensive.
- `promotions` lists discounts and the first check-in date they apply to.
- Our newest hotel, Fateh Sagar in Udaipur, opened on **16 May 2024**.

Three words you'll hear every day: **occupancy** (rooms sold ÷ rooms available), **ADR** (average daily rate: revenue ÷ rooms sold) and **RevPAR** (revenue ÷ rooms available).

Our AI assistant writes quick analyses for everyone here. Check its work before a price changes because of it.
