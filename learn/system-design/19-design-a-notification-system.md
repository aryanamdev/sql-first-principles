---
title: "Case study: design a notification system"
module: 4
minutes: 10
keyidea:
  - A notification service takes "tell this user X" from many teams and delivers it by push, SMS, email or in-app, with **preferences** respected.
  - Everything goes through **queues** per channel, with retries, rate limits and **deduplication**, so outages at a provider don't lose or repeat messages.
  - Some messages are critical (OTP, payment) and some are not (marketing). Give them **separate priorities**.
reasoning:
  - kind: bug
    prompt: |
      During a big marketing campaign, millions of promotional SMS fill the queue. Users trying to log in wait **15 minutes** for their one-time password. What's the design flaw?
    choices:
      - text: "The SMS provider is too slow."
        why: The provider is processing the queue in order. The problem is what's in front of the OTPs.
      - text: "OTPs share one queue with marketing messages. Critical messages need their own high-priority queue and capacity."
        correct: true
        why: |
          An OTP is useless after a few minutes; a promo can wait an hour. Separate queues (or strict priorities) with reserved provider capacity keep critical messages fast no matter how big a campaign is.
      - text: "Users should be told to try again later."
        why: That pushes the design problem onto users at the worst moment.
    takeaway: |
      Not all messages are equal. Separate critical traffic so bulk traffic can never block it.
video:
  why:
    - show: "The code that came too late"
      say: "You're trying to log in, and you're waiting for the code. A minute. Two minutes. You ask for another. Then three arrive together, and you've no idea which one works. Somebody designed that. Let's do better."
    - show: "Every team sends messages"
      say: "Order updates, one-time passwords, receipts, promotions. When every team calls SMS and email providers directly, you get duplicates, ignored preferences, and no idea what was sent."
  how:
    - show: "One service, many channels"
      say: "A notification service takes one request: tell this user this thing. It checks their preferences, picks push, SMS, email or in-app, and renders the message."
    - show: "Queues and priorities"
      say: "Everything goes through queues per channel and priority. That matters. If a marketing campaign shares a queue with one-time passwords, people wait fifteen minutes to log in."
      code: |
        sms.critical   ← OTPs
        sms.bulk       ← campaigns
    - show: "Retries without spam"
      say: "Workers retry with backoff, and fail over to a second provider. But check status before resending, or a timeout after a real send becomes a duplicate SMS."
    - show: "Would you want this one?"
      say: "And before sending anything at all, ask if you'd want it yourself. If people turn off your notifications because of the offers, they won't see the one that says their card was used in another city."
  recap:
    - show: "Separate critical traffic"
      say: "Critical messages get their own queue, so bulk traffic can never block them."
    - show: "Respect preferences, avoid repeats"
      say: "And respect preferences, and make sending safe to retry."
    - show: "Late is wrong"
      say: "A login code that arrives after five minutes isn't late. It's useless. So for each kind of message, decide how long it's worth anything, and after that, don't send it."
---
## Why

Almost every product sends notifications: order updates, OTPs, payment receipts, reminders, promotions. When each team calls SMS and email providers directly, you get duplicate messages, ignored preferences, no retries and no idea what was sent. A shared notification system fixes this once.

```guess
q: "Login codes and advertising share a queue. What happens on the day of a big campaign?"
options:
  - "Nothing"
  - "People wait minutes for their login code"
  - "The advertising gets lost"
answer: 1
why: "The codes are stuck behind a million adverts. Urgent things need a queue of their own."
```

## What

**Requirements:**

- Any service can say: send user U template T with data D.
- Channels: mobile push, SMS, email, in-app.
- Respect **user preferences** (opted out of marketing, quiet hours) and legal rules (unsubscribe links, DND for promotional SMS in India).
- Critical messages (OTP, security, payments) arrive within seconds; others can be slower.
- No duplicates; failures are retried; every message is traceable.

## How

1. **API:** `POST /notify {user_id, template, data, priority, idempotency_key}`. The idempotency key stops a retrying caller from sending twice.
2. **Router:** loads the user's preferences and contact details, picks channels, renders the template and drops anything the user opted out of.
3. **Queues per channel and priority:** `sms.critical`, `sms.bulk`, `email.bulk`, `push.critical`... Separate queues mean a campaign can't delay an OTP.
4. **Workers** call providers (an SMS gateway, an email service, Apple and Google push), with **timeouts, retries with backoff** and **per-provider rate limits**. If one SMS provider is down, fail over to a second.
5. **Status store:** every notification's state (queued, sent, delivered, failed) and provider id, for support and analytics. Delivery receipts arrive later by webhook.

**Scale check:** a campaign of 5 million messages over an hour is ~1,400/s. Queues absorb the burst; workers drain it within provider limits.

## Gotcha

Retries can turn into spam. If a provider times out *after* actually sending, a naive retry sends the SMS again. Store the provider's message id and check status before resending, or accept "at most once" for low-value messages.
