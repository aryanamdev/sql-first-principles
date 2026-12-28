---
title: "Partial failure"
module: 0
minutes: 10
keyidea:
  - "In a distributed system **some parts fail while others keep going**, and you often can't tell which."
  - "A **timeout** is a guess. No answer may mean slow, dead, or done with the reply lost."
  - "\"Exactly once\" delivery can't be guaranteed. Aim for **at least once, with processing that is safe to repeat**."
reasoning:
  - kind: concept
    prompt: "Your service asks a payment provider to charge a card, and the call times out after 5 seconds. What do you know?"
    choices:
      - text: "The charge failed, so tell the customer to try again."
        why: "It may have succeeded, and they'd pay twice."
      - text: "The charge succeeded, but slowly."
        why: "It may never have reached the provider."
      - text: "Only that there was no answer in 5 seconds. Ask the provider for the payment's status using your idempotency key, or repeat with the same key."
        correct: true
        why: "The timeout says something about your patience, not about the payment. The key makes finding out safe."
    takeaway: "A timeout means \"I don't know\". Write code for that, not for \"it failed\"."
video:
  why:
    - show: "Two generals"
      say: "Two generals are camped on two hills, with the enemy in the valley between them. They'll only win if they attack together. So one sends a messenger. Attack at dawn. But did he get through? He needs a reply. And the reply needs a reply. When can they be certain? Never. Think about that for a moment."
    - show: "That's every two computers"
      say: "That's not a story about war. It's any two computers with a network in between. And it isn't that we haven't been clever enough yet. It's been proved. There's no way to be completely sure."
  how:
    - show: "Half broken is the new broken"
      say: "On your laptop, things are simple. It works, or it crashes. With many machines, it's half broken. One's fine, one's gone, and one's answering, but very slowly. And that slow one is the worst, because everybody's politely waiting for it."
      points: ["One machine: works or crashes", "Many: some work, some don't, some are slow", "And you can't tell which"]
    - show: "Silence could mean anything"
      say: "You send a request, and nothing comes back. What happened? Maybe it never arrived. Maybe they're still working on it. Maybe they finished, and the answer got lost on the way home. From where you're sitting, it's the same silence."
      points: ["Never arrived", "Still working", "Done, but the reply got lost"]
    - show: "A timeout is a guess"
      say: "So we set a timeout. But let's be honest about what it is. It's not finding out that they're dead. It's getting tired of waiting. Too short, and you give up on people who were nearly there. Too long, and everyone queues up behind you."
    - show: "Exactly once is a fairy tale"
      say: "And people will promise you, exactly once. Your message will arrive once, no more, no less. It's a fairy tale. If you never send again, some get lost. If you do send again, some arrive twice. Those are your two choices."
      points: ["Send once: may be lost", "Send until confirmed: may arrive twice"]
    - show: "So make twice harmless"
      say: "So choose twice, and make twice harmless. Put a number on every message. Have I already done number forty one? Then I'll just say, done. And from the outside, it looks as if it happened exactly once."
      code: |
        INSERT INTO processed (message_id) VALUES (41)
        ON CONFLICT DO NOTHING;
  recap:
    - show: "Pull out a cable"
      say: "The people who are good at this break things deliberately. They switch off a machine on a Tuesday afternoon, while everybody's awake, and watch. It's far better than finding out on Saturday night."
    - show: "Get comfortable with maybe"
      say: "So this course asks you to get comfortable with maybe. We don't try to make sure that nothing fails. We make sure that it's all right when it does."
---
## Why

As soon as two machines cooperate, a new kind of failure appears: one part breaks and the rest carry on without knowing. Code written for one machine ignores this and loses or repeats work.

```guess
q: "You call another service, and get no answer within 5 seconds. Did it do the job?"
options:
  - "No"
  - "Yes"
  - "You can't know"
answer: 2
why: "The request may have been lost, may still be running or may be finished with the answer lost. Your code needs a plan for \"unknown\"."
```

## What

- **Partial failure:** some nodes or links fail while others work.
- **The two generals problem:** over a network that can lose messages, two sides can never be certain that they agree.
- **The usual false assumptions** (the "fallacies of distributed computing"): the network is reliable, latency is zero, bandwidth is infinite, the network is secure.

| Delivery | How | Risk |
|---|---|---|
| At most once | Send and forget | Lost messages |
| At least once | Repeat until confirmed | Duplicates |
| "Exactly once" | At least once + ignoring duplicates | Works inside a boundary you control |

## How

**Timeouts:** base them on measurement. If p99 is 200 ms, a 1 second limit rarely cuts off a healthy call. Pass the remaining time on: if the user waits at most 2 seconds, a call made after 1.5 seconds gets 0.5.

**Retries:** only for operations that are safe to repeat, with growing and randomised waits and a limit:

```
wait = random(0, min(cap, base × 2^attempt))
```

**Circuit breaker:** after many failures, stop calling for a while and fail at once, then let one test request through.

**Deduplication:** record the message id in the **same transaction** as the work.

```sql
BEGIN;
INSERT INTO processed (message_id) VALUES (41) ON CONFLICT DO NOTHING;
-- only if one row was inserted:
UPDATE wallets SET balance = balance + 500 WHERE user_id = 7;
COMMIT;
```

## Gotcha

Retries multiply. If three layers each try 3 times, one user request can become 27 calls to a database that is already struggling. Retry in one layer only.
