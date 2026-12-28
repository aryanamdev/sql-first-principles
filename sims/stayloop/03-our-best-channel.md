---
title: Should we push agents harder?
from: { name: Karan Bedi, role: Sales Manager }
brief: |
  Agents bring our most valuable guests: their bookings are clearly bigger than the app's. I'd like to move next quarter's budget to agents. Can you confirm with numbers?
frame:
  kind: frame
  prompt: |
    What does "most valuable" need to mean before we move money?
  choices:
    - text: The highest average booking price
      why: That's what the guest pays, not what we keep. Agents take 22% of it.
    - text: "What we **keep** per booking made: revenue from completed stays, minus commission, divided by all bookings from that channel"
      correct: true
      why: |
        It includes the commission, and the bookings that were cancelled and earned nothing. That's what one more booking from this channel is worth to us.
    - text: The number of bookings per channel
      why: It shows size, not value.
  takeaway: |
    Compare channels by what's left after their own costs.
task:
  prompt: |
    Per channel: number of bookings, average gross value per booking made (completed stays only count as revenue), and average net value per booking made, after commission. Round both to whole rupees. Highest net first.

    Columns: `channel`, `bookings`, `gross_per_booking`, `net_per_booking`.
  solution: |
    SELECT b.channel,
           count(*) AS bookings,
           round(sum(b.nights * b.rate) FILTER (WHERE b.status = 'stayed') / count(*)) AS gross_per_booking,
           round(sum(b.nights * b.rate * (1 - c.commission_pct / 100)) FILTER (WHERE b.status = 'stayed') / count(*)) AS net_per_booking
    FROM bookings b
    JOIN channels c ON c.name = b.channel
    GROUP BY b.channel
    ORDER BY net_per_booking DESC;
  ordered: true
  hints:
    - "A booking is worth `nights * rate`, and only if it was `stayed`."
    - "Join `channels`, and multiply by `(1 - commission_pct / 100)` for the net value."
    - "Divide by **all** bookings of the channel, not only the completed ones."
review:
  kind: ai
  prompt: |
    The AI assistant wrote: *"Agent bookings are worth ₹10,452 on average, against ₹9,465 for the app. Agents are 10% more valuable. Move the budget."*
  sql: |
    SELECT channel, round(avg(nights * rate)) AS avg_value
    FROM bookings
    GROUP BY channel;
  rows: 3
  choices:
    - text: The averages are wrong.
      why: They're calculated correctly. They just answer a different question.
    - text: "It counts cancelled bookings as if they'd been paid, and ignores the 22% commission. Per booking made we keep about ₹6,270 from agents and ₹7,160 from the app."
      correct: true
      why: |
        After commission, agents go from first place to last. The higher price is real, and the agent keeps more than the difference.
    - text: It should use the median.
      why: The distribution isn't the problem here. The missing cost is.
  takeaway: |
    A bigger sale is not a better sale until you've subtracted what it cost to get it.
memo:
  prompt: |
    Reply to Karan. He likes agents, so be fair as well as clear.
  rubric:
    - Agrees with what's true (agent bookings do have the highest price).
    - Shows the net value per booking for all three channels.
    - Says what this analysis can't tell (whether agent guests would have found us anyway, or fill nights that would be empty).
    - Recommends something concrete.
  sample: |
    **You're right that agent bookings are bigger. But we keep less from them.** Per booking made, after cancellations and commission:

    - Website: ₹7,439
    - App: ₹7,158
    - Agents: ₹6,273

    The 22% commission costs us more than the higher price brings in.

    **What this doesn't show:** if agents fill rooms that would otherwise stay empty, ₹6,273 is much better than nothing. I'd keep them for quiet nights.

    **My suggestion:** put the budget into the website, and ask our two biggest agents for 15% on weekdays. Shall we talk on Monday?
---
Commission is only paid on completed stays, so a cancelled agent booking costs no commission. It just earns nothing.
