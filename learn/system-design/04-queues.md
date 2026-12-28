---
title: Queues and background work
module: 1
minutes: 9
keyidea:
  - A **queue** lets one part of a system hand off work and move on; **workers** pick it up and do it later.
  - Queues **absorb spikes**, **decouple** services and let slow tasks (emails, invoices, video processing) happen outside the user's request.
  - Work can run **more than once** (retries, crashes), so workers must be **idempotent**, meaning safe to repeat.
reasoning:
  - kind: tool
    prompt: |
      After placing an order, the app sends a confirmation SMS, generates a PDF invoice and notifies the restaurant. All three happen inside the request, so checkout takes 4 seconds, and when the SMS provider is down, checkout fails. What's the better design?
    choices:
      - text: "Use a faster SMS provider."
        why: That speeds up one step, but checkout still breaks whenever any provider has a bad day.
      - text: "Save the order, reply to the user at once, and put the three tasks on a queue for workers to do in the background."
        correct: true
        why: |
          The user only needs to know the order is saved. The rest can follow seconds later. If the SMS provider is down, the task waits in the queue and is retried, and checkout still works. The order and its side jobs are now **decoupled**.
      - text: "Do the three tasks before saving the order."
        why: Then a failed SMS could stop an order from being saved at all, which is worse.
    takeaway: |
      Do in the request only what the user must wait for. Everything else goes on a queue.
video:
  why:
    - show: "The coffee shop trick"
      say: "You order a coffee. They take your money, write your name on a cup, and say, next please. They don't make you stand at the till while the milk heats up. That cup, sitting in a line of cups, is a queue."
    - show: "Not everything needs waiting for"
      say: "After an order, the app sends an SMS, makes an invoice, and notifies the restaurant. If all of that happens while the user waits, checkout is slow. And when the SMS provider is down, checkout fails."
  how:
    - show: "Hand it off"
      say: "A queue fixes this. Save the order, reply to the user at once, and put the other jobs on a queue. Workers pick them up a moment later."
    - show: "Absorb the spike"
      say: "Queues also absorb spikes. Ten thousand orders in a minute? The queue fills up, and workers drain it at their own pace, instead of the system falling over."
    - show: "Safe to repeat"
      say: "But a task can run twice, after a retry or a crash. Sending an SMS twice is annoying. Refunding twice is a disaster. So workers must be idempotent: check whether it was already done."
    - show: "A line that only grows"
      say: "And keep an eye on the length of that line. If cups arrive faster than drinks go out, the line doesn't just get long. It never stops growing. So watch it, and add another pair of hands before people get upset."
  recap:
    - show: "Only what the user waits for"
      say: "Do in the request only what the user must wait for. Everything else goes on a queue."
    - show: "Make workers idempotent"
      say: "And assume every task can run more than once."
    - show: "Must they wait for this?"
      say: "So look at anything slow that you've built, and for each step ask, does the person really have to stand here for this?"
---
## Why

Some work is slow (rendering a PDF, encoding a video), some depends on other companies' services (SMS, email, banks), and some arrives in bursts (a flash sale at 12:00). Doing all of it while the user waits makes the product slow and fragile. Queues let a system say "noted, I'll get to it" and move on.

```guess
q: "Checkout takes 6 seconds because it sends an SMS and makes a PDF. What do you do?"
options:
  - "A faster SMS provider"
  - "Answer at once, and do both a moment later from a queue"
  - "Ask users to be patient"
answer: 1
why: "The customer only has to wait until the order is safe. Everything else can happen afterwards."
```

## What

A **queue** is a list of tasks waiting to be done, stored safely by a system like RabbitMQ, Amazon SQS, Kafka (strictly a *log*, but used similarly) or even a database table.

- **Producers** put messages on the queue: `{"type": "send_sms", "order_id": 1001}`.
- **Workers** (consumers) take messages off, do the work and **acknowledge** it.
- If a worker crashes before acknowledging, the message becomes visible again and another worker retries it.

## How

Queues give you three things:

1. **Faster responses.** The user's request only saves the order and enqueues tasks; it returns in milliseconds.
2. **Spike absorption.** 10,000 orders arrive in a minute? The queue fills up and workers drain it at their own pace instead of the system falling over.
3. **Decoupling and resilience.** If the SMS service is down, messages wait and retry. The order service doesn't care.

The price you pay:

- **Eventual completion.** The SMS arrives a few seconds later, not instantly. Usually fine; sometimes not (a payment confirmation the user is staring at).
- **At-least-once delivery.** Because of retries, a task can run twice. A worker that sends an SMS twice is annoying; one that refunds twice is a disaster. So workers must be **idempotent**: before acting, check whether it was already done (for example, a unique `refund_id` the database refuses to insert twice).
- **Monitoring.** A queue that grows forever means workers can't keep up. Watch its length and the age of its oldest message.

## Gotcha

A queue is not a database. If you need to ask "what is the status of order 1001?", that answer belongs in a database. The queue only holds work in flight.
