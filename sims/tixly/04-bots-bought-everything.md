---
title: Bots bought all the tickets
from: { name: Sana Qureshi, role: Product Manager }
free: true
brief: |
  The indie gig sold out in 40 seconds and an hour later the same tickets were on resale sites at 5x. Fans are furious on Instagram. Some accounts bought 60 tickets each. Can we stop this?
frame:
  kind: frame
  prompt: |
    What is the problem the design must solve?
  choices:
    - text: "Make checkout faster so real fans get there first."
      why: Bots are faster than any human. A faster checkout helps them as much as anyone.
    - text: "A few automated clients are taking far more than their fair share. The system must limit how much each buyer can request and buy, and keep fair access when demand far exceeds supply."
      correct: true
      why: |
        It's a fairness and abuse problem: per-buyer limits, request rate limits, and a fair way to let people in when 50,000 want 2,000 tickets.
    - text: "Ban resale websites."
      why: That's outside our system, and the tickets would just move elsewhere.
  takeaway: |
    When demand far exceeds supply, design for fairness and abuse, not only for speed.
decisions:
  - kind: tool
    prompt: |
      Some accounts sent hundreds of hold requests a minute. What's the first line of defence?
    choices:
      - text: "Block IP addresses that send too many requests."
        why: Whole college hostels and mobile networks share IPs, so you'd block real fans, while bots rotate IPs cheaply.
      - text: "A **rate limit per account** on seat holds (for example 10 a minute) in a shared Redis token bucket, plus a hard **cap of 4 tickets per account per show** enforced in the database."
        correct: true
        why: |
          Account limits target the abuser, not the network. The ticket cap is a rule in the database (count of held or sold seats per account per show), so no amount of speed gets around it.
      - text: "Add a CAPTCHA to the home page."
        why: Bots go straight to the API, and CAPTCHAs on browsing annoy every fan. Friction belongs at the purchase step, if at all.
    takeaway: |
      Limit the buyer, not the network, and enforce caps where the sale is recorded.
  - kind: better
    prompt: |
      For the next big show, 50,000 people will want 2,000 tickets at 12:00. How do you keep it fair and keep the system up?
    choices:
      - text: "Let everyone hit checkout at once; the fastest wins."
        why: The fastest are bots, and 50,000 simultaneous checkouts overload the database.
      - text: "A **virtual waiting room**: everyone who arrives before 12:00 gets a random place in a queue; people are let into checkout at a rate the system can handle."
        correct: true
        why: |
          Random order removes the advantage of being a millisecond faster, and admitting a steady flow (say 500 a minute) turns a spike into a level the database handles. People see their place in line, which is calmer than refreshing an error page.
      - text: "Raise prices so fewer people try."
        why: That's a business decision, not a fix for bots or overload.
    takeaway: |
      A queue in front of a scarce resource gives fairness and protects capacity at the same time.
review:
  kind: ai
  prompt: |
    The AI assistant suggested: *"Limit each IP address to 4 tickets per show."* Why is this a weak design?
  choices:
    - text: "4 is too generous."
      why: The number isn't the main issue.
    - text: "IPs aren't people. A hostel or office on one IP can only buy 4 tickets total, while bots spread across thousands of IPs. Limit per verified account (and payment method) instead."
      correct: true
      why: |
        It punishes groups of real fans and barely slows bots. Per-account caps, tied to a verified phone number and payment method, are much harder to multiply.
    - text: "IP limits should be per day, not per show."
      why: Still the wrong identity to limit.
  takeaway: |
    Choose the identity you limit carefully. It should be costly for an abuser to get many of them.
memo:
  prompt: |
    Reply to Sana: what you'll change before the next big sale, and what fans will experience.
  rubric:
    - Names the per-account limits (request rate and a ticket cap per show) and where they're enforced
    - Explains the waiting room and why random order is fairer than fastest-first
    - Explains why IP limits alone are a bad idea
    - Mentions how you'll measure it (tickets per account, resale listings, waiting-room drop-off)
  sample: |
    **What's changing before the next big sale:**

    1. **Max 4 tickets per account per show**, enforced in the database, and accounts need a verified phone number. Holding seats is also limited to 10 attempts a minute per account.
    2. **A waiting room** for big shows. Everyone who arrives before 12:00 gets a random place in line, and we let people into checkout at a steady pace. Being a bot that clicks faster no longer helps.

    **What fans see:** "You're number 3,212 in line, about 6 minutes." Then a normal checkout, without errors or refreshing.

    **What we're not doing:** limiting by internet address. A whole hostel shares one, and bots have thousands.

    **How we'll know:** I'll report tickets per account (target: no account over 4), how many people left the queue, and resale listings for the next show compared with this one.
---
**Data you have:** 31 accounts bought 1,140 of the 2,000 tickets. Those accounts were all created in the previous 48 hours, and most used the same 3 payment cards.
