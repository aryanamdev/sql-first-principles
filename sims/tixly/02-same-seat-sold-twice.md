---
title: Two people got the same seat
from: { name: Kavya Iyer, role: Head of Support }
free: true
brief: |
  At last night's comedy show two people turned up with tickets for seat F-12. Both paid. Both have the email. It's embarrassing and it's happened 4 times this month, always on sold-out shows. How is this even possible?
frame:
  kind: frame
  prompt: |
    What is the precise problem to solve?
  choices:
    - text: "Support needs a faster way to refund one of the two customers."
      why: That handles the symptom after the damage. The ticket asks how it's possible, and how to stop it.
    - text: "Two purchases of the same seat can both succeed when they happen at almost the same moment. The system must make selling a seat an all-or-nothing, one-winner operation."
      correct: true
      why: |
        "Only on sold-out shows" and "almost at once" point to a **race condition**: two requests both read "seat F-12 is free", then both write "sold". The fix belongs where the seat changes hands.
    - text: "The confirmation email is being sent twice."
      why: Two different customers paid. It's two sales, not one email sent twice.
  takeaway: |
    "Only under heavy load" and "two at once" are the signature of a race condition. Look at check-then-write steps.
decisions:
  - kind: bug
    prompt: |
      Today's checkout does this:
      ```
      seat = SELECT status FROM seats WHERE id = 'F-12'
      if seat.status == 'available':
          UPDATE seats SET status = 'sold', order_id = :order WHERE id = 'F-12'
      ```
      Why can two buyers both succeed?
    choices:
      - text: "The UPDATE statement has a syntax error."
        why: It runs fine. Each request on its own is correct.
      - text: "Both requests can run the SELECT before either runs the UPDATE, so both see 'available' and both write 'sold'."
        correct: true
        why: |
          The check and the write are two separate steps with a gap between them. Under load, two requests land in that gap together. Each overwrites the other, and both customers are told "success".
      - text: "Read replicas are returning stale data."
        why: Stale reads can make it worse, but even reading from the primary has the same gap between check and write.
    takeaway: |
      A check followed by a separate write is not safe under concurrency. Make them one atomic step.
  - kind: better
    prompt: |
      Which change guarantees only one buyer gets F-12?
    choices:
      - text: "Add a 2-second sleep between the check and the update."
        why: That widens the gap and makes collisions more likely, not less.
      - text: "Make the write conditional: `UPDATE seats SET status='held', order_id=:o, held_until=now()+'10 min' WHERE id='F-12' AND status='available'`, and treat 0 rows updated as 'seat taken'."
        correct: true
        why: |
          The database applies the condition and the change in one atomic statement, so only one request can match. The loser gets 0 rows back and a clear "someone just took this seat". The **hold** with an expiry lets the winner pay; an unpaid hold is released after 10 minutes.
      - text: "Check availability in the browser before sending the request."
        why: The browser can't see other people's purchases in the same millisecond, and anyone can bypass browser checks.
    takeaway: |
      Let the database enforce "only if still available" in the same statement that changes the row.
review:
  kind: ai
  prompt: |
    The AI assistant suggested: *"Cache seat availability in Redis for 30 seconds so checkout reads are faster, and check the cache before selling."* What's the problem?
  choices:
    - text: "Redis is too slow for this."
      why: Redis is very fast. Speed isn't the issue.
    - text: "A cached 'available' can be up to 30 seconds old, so more buyers would see a seat as free after it's sold. Caching is fine for the event page, never for the decision to sell."
      correct: true
      why: |
        This makes the double-sale bug worse. Display can be slightly stale; the **sale** must be decided by the source of truth with an atomic, conditional write.
    - text: "30 seconds is too short; it should be 5 minutes."
      why: Longer staleness makes double sales even more likely.
  takeaway: |
    Cache what you show, never what you decide with. Decisions about money and inventory go to the source of truth.
memo:
  prompt: |
    Reply to Kavya: why it happened, what you're changing, and what customers will see now.
  rubric:
    - Explains the cause in plain words (two purchases checked at the same moment and both saw the seat as free)
    - Describes the fix (one atomic conditional update; a 10-minute hold while the customer pays)
    - Says what the losing customer sees (a clear "this seat was just taken" message, no charge)
    - Rejects caching for the sell decision, and says why
  sample: |
    **Why it happened:** on sold-out shows, two people sometimes click "buy" on the same seat within milliseconds. Our code checked "is it free?" and then, separately, marked it sold. Both checks said free, so both sales went through.

    **The fix (shipping this week):** selling a seat is now one step the database does atomically: "mark F-12 held for this order, **only if it is still free**". Only one request can win. The winner gets 10 minutes to pay; unpaid holds are released automatically.

    **What customers see:** the second person gets "Someone just took this seat, pick another" before paying anything. No double tickets, no refunds.

    **What we won't do:** cache seat availability for the purchase step. Caches can be seconds old; that's fine for showing the seating chart, not for selling.
---
**Data you have:** all four double sales were on sold-out shows; in each case the two orders were created less than 300 ms apart.
