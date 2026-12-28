---
title: Timeouts, retries and idempotency
module: 3
minutes: 10
keyidea:
  - Every call over a network can be **slow, fail, or succeed without you hearing back**. Design for all three.
  - '**Timeouts** stop you waiting forever; **retries with backoff and jitter** recover from brief failures without stampeding.'
  - A retry can repeat work, so operations that matter must be **idempotent**. An **idempotency key** makes "do it again" safe.
reasoning:
  - kind: bug
    prompt: |
      A user taps "Pay ₹500". The app calls the payment API, which charges the card, but the response is lost on a weak connection. The app times out and automatically retries. The user is charged **twice**. What design prevents this?
    choices:
      - text: "Never retry payments."
        why: Then any brief network blip makes the payment fail, even when a retry would have worked fine.
      - text: "Send a unique idempotency key with the request; the payment service returns the original result for a repeated key instead of charging again."
        correct: true
        why: |
          The app generates one key (say, a UUID) per payment attempt and sends it on every retry. The server stores the key with the result; when it sees the same key again, it replies with the saved result. Stripe and many payment APIs, and banking systems, work this way.
      - text: "Use a longer timeout."
        why: That makes this case rarer but not impossible. Responses can be lost however long you wait.
    takeaway: |
      If an operation must happen exactly once, make repeating it harmless. Retries are only safe on idempotent operations.
video:
  why:
    - show: "Did my message go through?"
      say: "You text a friend, I've sent you the money. No reply. Did she get it? Is her phone off? Did she read it, and forget to answer? From where you're standing, those all look exactly the same. That's the network, all day long."
    - show: "The third outcome"
      say: "On one computer, a call either works or crashes. Over a network there's a third outcome, and it's the dangerous one. You don't know. The request might have succeeded, and the reply got lost."
  how:
    - show: "Timeouts and retries"
      say: "So every call needs a timeout, so you never wait forever. And retries recover from brief failures. Wait a little longer each time, and add some randomness, so a thousand clients don't retry at the same instant."
    - show: "The double charge"
      say: "But a retry can repeat work. The bank charged the card, the reply was lost, the app retried, and the customer paid twice."
    - show: "Idempotency keys"
      say: "The fix is an idempotency key. The app sends one unique key per payment, on every retry. The server stores it, and a repeated key returns the original result instead of charging again."
      code: |
        POST /payments  Idempotency-Key: 7f3a...
        seen before? → return saved result
    - show: "Pressing the lift button"
      say: "Think of the button for a lift. You can press it once, or eleven times. One lift comes. That's what we want. An operation where asking twice does no more than asking once."
  recap:
    - show: "Plan for not knowing"
      say: "Every network call can be slow, fail, or succeed silently."
    - show: "Make repeats harmless"
      say: "And retries are only safe when repeating an operation does no harm."
    - show: "What if this runs twice?"
      say: "So put this on a sticky note above your desk. What if this runs twice? If the answer makes you nervous, you've found your next task."
---
## Why

On one computer, calling a function either returns or crashes. Over a network there's a third outcome, the dangerous one: **you don't know**. The request might not have arrived, might have arrived and failed, or might have **succeeded** while the reply got lost. Every distributed system has to decide what to do in that fog.

```guess
q: "The payment request times out. You simply send it again. What can happen?"
options:
  - "Nothing, the first one failed"
  - "The customer pays twice"
  - "The bank blocks you"
answer: 1
why: "The first one may have worked, with only the reply lost. An idempotency key makes the second attempt safe."
```

## What

- **Timeout:** the maximum time you'll wait for a reply. Without one, a single slow service can make every caller wait forever, using up threads and connections until the whole system stalls.
- **Retry:** trying again after a failure or timeout. Most network failures are brief, so retries fix a lot.
- **Idempotent operation:** doing it twice has the same effect as doing it once. "Set the address to X" is idempotent. "Add ₹500 to the balance" is not.
- **Idempotency key:** a unique id the client attaches to a request so the server can recognise a repeat and not do the work again.

## How

Good retry behaviour has three parts:

1. **Retry only what is safe:** reads, idempotent writes, or writes protected by an idempotency key.
2. **Back off:** wait longer each time (0.2 s, 0.4 s, 0.8 s...), so a struggling service gets room to recover.
3. **Add jitter:** randomise each wait slightly, so a thousand clients don't all retry at the same instant.

And cap the number of retries. Endless retries turn a small outage into a self-inflicted overload.

Implementing an idempotency key on the server:

```
on POST /payments with key K:
    if K is already stored: return the stored result
    do the charge
    store K with the result (unique constraint on K)
    return the result
```

The database's **unique constraint** on the key is what guarantees that two retries arriving at the same moment can't both charge.

## Gotcha

Timeouts must shrink as you go deeper. If the app waits 5 s for the API, and the API waits 10 s for the database, the app gives up and retries while the first request is still running, doubling the load on a database that's already slow.
