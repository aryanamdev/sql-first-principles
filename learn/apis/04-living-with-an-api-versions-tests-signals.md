---
title: "Living with an API: versions, tests, signals"
module: 3
minutes: 10
keyidea:
  - "**Adding** is safe, **removing or changing meaning** breaks people. Prefer adding, and version only for real breaks."
  - "Test in layers: many fast **unit** tests, fewer **integration** tests with a real database, and **contract** tests between teams."
  - "Give every request an **id**. Logs say what happened, metrics how often, traces where the time went."
reasoning:
  - kind: better
    prompt: "You want to change `\"amount\": 499` (rupees) to paise, `\"amount\": 49900`. Hundreds of partners use the API. What is the safest way?"
    choices:
      - text: "Change it and email everyone."
        why: "Some won't read it, and they'll charge or refund 100 times too much."
      - text: "Add a new field, `\"amount_paise\": 49900`, keep `amount`, announce a retirement date and watch who still uses the old one."
        correct: true
        why: "Old clients keep working, new ones move when they're ready, and the clear name prevents confusion."
      - text: "Detect the partner and send whichever they expect."
        why: "You'd have to maintain hidden rules for hundreds of partners."
    takeaway: "Never change the meaning of a field. Add a new one."
video:
  why:
    - show: "You renamed one field"
      say: "It's a small tidy-up. You rename a field from name to full name. Much clearer. All your tests pass. Ten minutes later, the mobile app shows a blank space where everybody's name should be, on two million phones. And you can't update those phones."
    - show: "Other people live here now"
      say: "Once somebody uses what you've built, it isn't only yours any more. It's like being a landlord. You can add a cupboard. You can't take away the kitchen."
  how:
    - show: "Add, don't take away"
      say: "So the first rule is, add, never take away. Want a better name? Add the new one, keep the old one, and tell people. Watch who's still using the old one. When nobody is, and only then, remove it."
      points: ["Add the new field", "Fill both for a while", "Tell people, give a date", "Measure who still uses the old one", "Then remove it"]
    - show: "When you truly must"
      say: "And if you really have to break something, make a version two next to version one. Both work. It costs you, because now you're looking after two. So do it rarely."
    - show: "Three kinds of tests"
      say: "Then, how do you change it without being scared? Tests. Lots of small ones that check one rule, in a millisecond. A few that use a real database, because that's where the surprises are. And one kind that people forget. A test that says, this is what the mobile app expects from me."
      points: ["Unit: one rule, very fast", "Integration: with a real database", "Contract: what others expect of you"]
    - show: "What happened at 9:42?"
      say: "And after it's live, someone will write to you. It failed at nine forty two. What now? If each request has its own number, and that number's in every log line, you type it in, and read the whole story from beginning to end."
      points: ["One id per request", "In every log line", "In the error the user sees"]
    - show: "Four numbers on the wall"
      say: "You don't need fifty charts. How many requests, how many are failing, how slow are the slow ones, and how full are we? With those four, you'll notice almost anything."
  recap:
    - show: "Imagine the oldest phone"
      say: "So before you change anything, picture the oldest phone out there, with an app from two years ago, that nobody ever updated. Will it still work?"
    - show: "Be a good landlord"
      say: "If the answer's yes, go ahead. And you'll sleep well, which is rather the point."
---
## Why

Writing an API takes weeks. Living with it takes years. During that time it has to change without breaking the programs that depend on it, and you have to find out what went wrong from the outside.

```guess
q: "Which change to a public API is safe?"
options:
  - "Renaming `name` to `full_name`"
  - "Adding a new optional field"
  - "Sending amounts in paise instead of rupees"
answer: 1
why: "Existing programs ignore a new field. The other two break them, and you may not hear about it until customers complain."
```

## What

| Change | Safe? |
|---|---|
| Add an optional request field | Yes |
| Add a field to the response | Yes, if clients ignore unknown fields |
| Add a new value to an existing list of statuses | Risky, clients may not expect it |
| Rename or remove a field | No |
| Change a type or a unit (rupees to paise) | No |
| Make an optional field required | No |

## How

**Retiring a field:** add the new one, return both, announce a date, send `Deprecation` and `Sunset` headers, log who still uses the old one, contact them, then remove it.

**Testing**

```
contract      a few     does our response match what the app expects?
integration   some      API + real Postgres in a container
unit          many      delivery_fee(499) == 0
```

Test the unhappy paths first: missing fields, wrong owner, repeated request, dependency down.

**Signals**

```json
{"time":"2026-03-10T09:42:11Z","level":"error","request_id":"a81f",
 "route":"POST /orders","status":502,"ms":3012,
 "error":"payment provider timed out"}
```

- **Logs:** structured, with a request id, never with passwords or card numbers.
- **Metrics:** traffic, errors, latency (p50, p95, p99), saturation.
- **Traces:** pass the request id on to every service you call, using the `traceparent` header.

## Gotcha

Mocking the database in every test hides the bugs that live **between** your code and the database: constraints, transactions, time zones. Keep some tests that run against the same database version you use in production.
