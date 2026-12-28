---
title: "Patterns: outbox, sagas and event sourcing"
module: 4
minutes: 11
keyidea:
  - "The **outbox** saves the change and the message in one transaction, so neither can exist without the other."
  - "A **saga** replaces one big transaction with steps, each with a **compensating** action to undo it."
  - "**Event sourcing** stores what happened and derives the current state from it. It's powerful, and costly to live with."
reasoning:
  - kind: bug
    prompt: "Code saves an order, commits, and then publishes `order.paid` to a queue. About once in 50,000 orders, the warehouse never hears about one. What is the right fix?"
    choices:
      - text: "Publish first, then save."
        why: "Then the warehouse sometimes packs orders that were never saved."
      - text: "Retry publishing three times."
        why: "It helps when the queue is briefly down, but not when the process dies between the commit and the publish."
      - text: "Write the event to an outbox table in the same transaction, and let a separate worker publish it."
        correct: true
        why: "The event exists exactly when the order does. The worker keeps trying until it's sent, and consumers ignore duplicates."
    takeaway: "If two systems must agree, write the intention down in one of them first."
video:
  why:
    - show: "The order nobody packed"
      say: "A customer pays. You save the order. And then you send a message to the warehouse. But right in between, the server restarts. So the order's there, the money's gone, and the warehouse has never heard of it. A week later, there's a very angry email."
    - show: "Two places, no shared transaction"
      say: "You could turn it round. Message first, then save. Now the warehouse packs an order that doesn't exist. Whichever way you do it, there's a gap in the middle. Because the database and the message queue don't share a transaction."
  how:
    - show: "Put the letter in the same drawer"
      say: "So here's the trick. Don't send the message. Write it down, in the same database, in the same transaction as the order. Both are saved, or neither. Then somebody else walks past every second, picks up new letters from the drawer, and posts them."
      code: |
        BEGIN;
        INSERT INTO orders ...;
        INSERT INTO outbox (event) VALUES ('order_paid');
        COMMIT;
    - show: "It might be sent twice"
      say: "Could it be posted twice? Yes, if he falls over right after posting, and before crossing it off. But we know what to do about that, don't we? Number them, and let the warehouse ignore the ones it's already seen."
    - show: "Booking a holiday"
      say: "Next one. You're booking a trip. Flight, hotel, car. Three different companies, so there's no big undo button. You've booked the flight, and the hotel, and there are no cars. Now what? You go backwards. Cancel the hotel. Cancel the flight."
      points: ["Book flight → cancel flight", "Book hotel → cancel hotel", "Book car: failed", "So undo hotel, then flight"]
    - show: "Undo isn't time travel"
      say: "That's a saga. Each step comes with its own way back. But be careful, undoing isn't time travel. You can't unsend an email. You can only send another one, saying sorry. So put the steps that can't be undone at the very end."
    - show: "Keep the diary, not the summary"
      say: "And the last one is a different way of seeing things. Usually, we store how things are now. Balance, eighty rupees. Event sourcing stores what happened. Got a hundred, spent twenty. Then you can always work out the balance, and you can answer questions that nobody had thought of yet."
      points: ["State: balance is 80", "Events: +100, -20", "Replay the events, get the state"]
    - show: "Don't fall in love too quickly"
      say: "People fall in love with this one. It is lovely. But a diary from five years ago has to stay readable, forever. So use it where history really matters, like money. Not for somebody's profile picture."
  recap:
    - show: "Find the gap"
      say: "So here's what to take to work. Whenever your code changes two different systems, put your finger between those two lines, and ask, what if it stops here?"
    - show: "You've come a long way"
      say: "You started with two generals who could never be sure. And now you know how to build something solid on top of that. It's a strange thing, making something reliable from parts that aren't. And it's rather wonderful."
---
## Why

One business action often touches several systems: a database, a queue, a partner's API. No transaction covers them all, so a crash in the middle leaves them disagreeing.

```guess
q: "Your code saves an order and **then** sends a message to the warehouse. What can go wrong?"
options:
  - "Nothing, the order is safe"
  - "It stops in between: the order exists, and the warehouse never hears about it"
  - "The message arrives before the order"
answer: 1
why: "There's a gap between two systems. The outbox closes it by saving the message together with the order."
```

## What

| Pattern | Problem it solves |
|---|---|
| **Transactional outbox** | Save data **and** publish a message, reliably |
| **Idempotent consumer** | Messages arrive more than once |
| **Saga** | A process over several services with no shared transaction |
| **Event sourcing** | Full history needed, current state derived |

## How

**Outbox**

```sql
BEGIN;
INSERT INTO orders (id, total) VALUES (42, 499);
INSERT INTO outbox (id, topic, payload)
VALUES (gen_random_uuid(), 'order.paid', '{"order_id": 42}');
COMMIT;
```

A relay sends unsent rows and marks them. It can poll the table (`FOR UPDATE SKIP LOCKED` lets several workers share the job), or read the database's change log (**change data capture**, for example Debezium).

**Saga**

| Step | Compensation |
|---|---|
| Reserve stock | Release stock |
| Charge payment | Refund |
| Book courier | Cancel booking |
| Send confirmation | (none, so do it last) |

- **Orchestration:** one coordinator tells each service what to do. Easier to follow and debug.
- **Choreography:** services react to each other's events. Fewer central parts, harder to see the whole.

Save the saga's progress, so a restarted coordinator knows where to continue. Compensations must be idempotent and be retried until they succeed.

**Event sourcing:** append events, never edit them. Build **projections** (read models) from them, and take **snapshots** so you don't replay everything. To correct a mistake, add a new event.

## Gotcha

A saga isn't isolated. Between steps, others can see an order that's paid but not confirmed. Give such states honest names (`pending`), and make sure that the screens and other services understand them.
