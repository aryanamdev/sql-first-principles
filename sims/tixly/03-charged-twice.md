---
title: Customers charged twice
from: { name: Rohan Desai, role: Finance Lead }
free: true
brief: |
  Bank statements show 37 customers paid twice for the same order last month, mostly on mobile data. We refunded them manually. Please make this stop, finance can't do this every month.
frame:
  kind: frame
  prompt: |
    Mostly on mobile data, same order, paid twice. What's the real problem?
  choices:
    - text: "Customers are clicking 'Pay' twice on purpose."
      why: A few might, but 37 cases clustered on weak networks point to the system repeating a request, not people choosing to.
    - text: "On flaky connections a payment can succeed while the response is lost, and the retry is treated as a brand-new payment. Repeating the request must not repeat the charge."
      correct: true
      why: |
        Over a network there's a third outcome besides success and failure: **unknown**. The app times out, retries, and the server charges again. The fix is making the payment request **idempotent**.
    - text: "The payment gateway is unreliable and should be replaced."
      why: Gateways do have hiccups, but retries happen with any provider. Our side has to handle repeats.
  takeaway: |
    "Only on bad networks" and "same order, twice" point to retries. Make repeated requests harmless.
decisions:
  - kind: better
    prompt: |
      Where does the protection belong?
    choices:
      - text: "Disable the Pay button for 5 seconds after a tap."
        why: Helps with double taps, but the app's own automatic retry after a timeout still goes through.
      - text: "Send an **idempotency key** (one per checkout attempt) with every payment request and retry; the server stores it with a unique constraint and returns the saved result for a repeated key."
        correct: true
        why: |
          The app generates the key once and reuses it on every retry. The first request charges and saves `key → result`. Any repeat finds the key and returns the same result without charging. The unique constraint makes two simultaneous retries safe too.
      - text: "Stop retrying payment requests entirely."
        why: Then every brief network blip fails the payment, even when a retry would have worked.
    takeaway: |
      The client makes repeats recognisable (a key); the server makes them harmless (store and return the first result).
  - kind: bug
    prompt: |
      Payments are confirmed when the gateway calls our **webhook** ("payment 8812 succeeded"). Gateways may send the same webhook more than once. What must the webhook handler do?
    choices:
      - text: "Mark the order paid and issue tickets every time it arrives."
        why: A repeated webhook would issue tickets twice or run follow-up actions twice.
      - text: "Record the gateway's payment id with a unique constraint and do the work only the first time; reply 200 OK to repeats."
        correct: true
        why: |
          Webhooks are delivered **at least once**. The handler must be idempotent too: the first delivery changes state; repeats are acknowledged and ignored. Also verify the webhook's signature so nobody can fake one.
      - text: "Reject webhooks that arrive more than once with an error."
        why: An error makes the gateway retry even harder. Acknowledge repeats, just don't act on them.
    takeaway: |
      Every message between systems can arrive twice. Both the API and the webhook handler need to be idempotent.
review:
  kind: ai
  prompt: |
    The AI assistant proposed: *"Before charging, check whether this customer has a successful payment in the last 60 seconds for the same amount; if so, skip the charge."* What's wrong with it?
  choices:
    - text: "60 seconds is too long."
      why: The window isn't the core problem.
    - text: "It guesses duplicates from timing and amount. It blocks real second purchases (two shows at the same price), misses retries after 60 s, and two simultaneous retries can both pass the check."
      correct: true
      why: |
        A heuristic is not a guarantee. An idempotency key identifies *this exact attempt*, works at any delay, and the unique constraint handles simultaneous retries.
    - text: "It should check the last 24 hours instead."
      why: A longer window blocks even more genuine purchases.
  takeaway: |
    Don't infer duplicates from coincidences. Give each attempt an identity and enforce it in the database.
memo:
  prompt: |
    Reply to Rohan: why customers were charged twice, what changes, and how finance will know it worked.
  rubric:
    - Explains the cause simply (the payment went through but the phone never heard back, so the app tried again)
    - Describes idempotency keys for payment requests in plain words
    - Covers duplicate webhooks from the gateway
    - Says how success is measured (double charges per month, with a target of zero) and what happens to past cases
  sample: |
    **Why it happened:** on weak mobile networks, the payment often went through but the reply never reached the phone. The app assumed it failed and tried again, and we treated the retry as a new payment.

    **The fix:** each checkout now carries a one-time code. If the same code arrives twice, we return the first result instead of charging again. The gateway's confirmations ("payment succeeded") are also recorded once, so a repeated confirmation can't issue tickets twice.

    **How you'll know:** I've added a daily check that flags any order with more than one successful payment. The target is zero; I'll share the count weekly for a month.

    **Past cases:** the 37 refunds are done; no further action needed.
---
**Data you have:** 37 double charges last month; 31 on mobile data; the second charge came 8 to 40 seconds after the first, which matches the app's retry timer.
