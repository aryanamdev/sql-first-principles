---
title: Rate limiting and graceful degradation
module: 3
minutes: 8
keyidea:
  - '**Rate limiting** caps how many requests a user or client can make in a time window, protecting the system from abuse and accidents.'
  - Under overload, **shed load** deliberately. Reject some requests fast instead of serving every request slowly.
  - '**Graceful degradation** keeps the core working when a part fails: hide recommendations, keep checkout.'
reasoning:
  - kind: better
    prompt: |
      During a flash sale, the recommendations service ("customers also bought") becomes very slow, and product pages start timing out because they wait for it. What's the best response?
    choices:
      - text: "Keep waiting for recommendations; they increase sales."
        why: A page that never loads sells nothing. The optional part is taking down the essential part.
      - text: "Give the recommendations call a short timeout and render the page without them if it's slow."
        correct: true
        why: |
          The product page's core job is price, stock and the buy button. Recommendations are a nice extra. Dropping the extra keeps the core fast, which is **graceful degradation**. A **circuit breaker** can stop calling the slow service entirely for a while, giving it room to recover.
      - text: "Turn off the whole website until the sale ends."
        why: That's the opposite of graceful.
    takeaway: |
      Decide in advance which features are core and which are optional, and make optional ones fail quietly.
---
## Why

Systems rarely fail all at once. They fail because demand outgrows capacity (a sale, a bot, a bug that loops) or because one dependency gets slow and drags everything down with it. Good systems plan for this: they protect themselves and keep the most important things working.

## What

- **Rate limiting:** a rule like "each user may make 100 requests per minute" or "each IP may try to log in 5 times per 10 minutes". Requests over the limit get **HTTP 429 Too Many Requests**.
- **Load shedding:** when the system is overloaded, rejecting some requests immediately (often lower-priority ones) so the rest can be served well.
- **Graceful degradation:** when a non-essential part fails, the product keeps working without it.
- **Circuit breaker:** after repeated failures calling a service, stop calling it for a while and use a fallback, then test it again later.

## How

A common rate-limiting method is the **token bucket**:

- Each user has a bucket holding up to, say, 100 tokens.
- Tokens refill at a steady rate (100 per minute).
- Each request spends one token. An empty bucket means the request is refused.

This allows short bursts (up to the bucket size) while capping the average rate. The counts usually live in a fast shared store like Redis, so every server enforces the same limit.

For degradation, classify features ahead of time:

| Feature on a product page | Core or optional | If it fails |
|---|---|---|
| Price, stock, buy button | Core | Must work; worth the most engineering |
| Reviews | Optional | Show "Reviews unavailable" |
| Recommendations | Optional | Hide the section |
| Personalised banner | Optional | Show a default banner |

## Gotcha

Rate limits protect you from your own customers' bugs too. A partner's script with a retry loop can send millions of requests in minutes. Limits per API key turn that from an outage into an error message for one partner.
