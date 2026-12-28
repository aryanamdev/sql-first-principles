---
title: "Case study: design a rate limiter"
module: 4
minutes: 10
keyidea:
  - A rate limiter answers one question per request, very fast. Is this caller still under its limit?
  - The **token bucket** allows short bursts and a steady average. Counts live in a **shared fast store** (Redis) so every server agrees.
  - Decide what happens when the limiter itself fails, whether to **fail open** (allow) or **fail closed** (block), per endpoint.
reasoning:
  - kind: bug
    prompt: |
      Each of 10 app servers keeps its own in-memory counter and allows **100 requests per minute** per user. A scraper sends 900 requests a minute, spread evenly across servers. What happens?
    choices:
      - text: "It is blocked after 100 requests."
        why: No single server sees more than about 90 requests from it, so none of them blocks it.
      - text: "All 900 get through, because each server only counts its own share."
        correct: true
        why: |
          With local counters the real limit is 100 × the number of servers. A shared counter (an atomic increment in Redis with an expiry, or a token bucket stored there) makes all servers enforce one limit together.
      - text: "The load balancer blocks it automatically."
        why: A plain load balancer spreads requests; it doesn't count per user unless you configure that.
    takeaway: |
      A limit is only as real as the counter behind it. Shared limits need shared state.
video:
  why:
    - show: "The free samples table"
      say: "There's a table at the mall with free samples. One each, please. But there's always somebody who comes back eleven times. You don't want to close the table. You just want to slow him down."
    - show: "Every API gets abused"
      say: "Every public API gets abused eventually. Scrapers, password guessing, a partner's script stuck in a retry loop. A rate limiter is the bouncer at the door."
  how:
    - show: "Token bucket"
      say: "The popular method is a token bucket. Each user has a bucket of tokens that refills steadily. Each request spends one. Empty bucket, and the request gets a too-many-requests error."
    - show: "Shared counters"
      say: "Here's the trap. If ten servers each count on their own, the real limit is ten times higher. So the counts live in a shared fast store like Redis, updated atomically."
      code: |
        10 servers × 100/min each
        = 1,000/min in practice
    - show: "When the limiter fails"
      say: "And decide what happens if Redis is down. For login, fail closed and block. For browsing, fail open and allow, because blocking every customer is worse."
    - show: "Tell them when to come back"
      say: "And be polite about it. Don't just say no. Say, try again in twenty seconds. Well behaved programs will read that and wait, and you've saved everyone a lot of banging on the door."
  recap:
    - show: "Shared limits need shared state"
      say: "A limit is only as real as the counter behind it."
    - show: "Limit people, not just IPs"
      say: "And limit by user or API key where you can. A whole hostel can share one IP address."
    - show: "Who gets hurt?"
      say: "So before you choose a number, picture two people. The one attacking you, and the honest one on a bad day. Your limit has to stop the first, without punishing the second."
---
## Why

Every public API gets abused eventually: scrapers, brute-force login attempts, a partner's script stuck in a retry loop. A rate limiter is the bouncer at the door. It's also a favourite interview question, because it's small but forces you to think about shared state, speed and failure.

```guess
q: "You allow 100 requests a minute, and each of your 10 servers counts for itself. What's the real limit?"
options:
  - "100"
  - "Up to 1,000"
  - "10"
answer: 1
why: "Each server sees only its own share. The counter has to be in one shared place."
```

## What

**Requirements:**

- Limit requests per **key** (user id, API key or IP), with different limits per endpoint: `100/min` for reads, `5/10 min` for login.
- Decide in **under a millisecond or two**; it runs on every request.
- Work across many app servers.
- Tell clients clearly: HTTP **429 Too Many Requests**, with a `Retry-After` header.

**Algorithms:**

| Algorithm | Idea | Trade-off |
|---|---|---|
| Fixed window | Count per calendar minute | Simple; allows 2× bursts at window edges |
| Sliding window | Count the last 60 s | Smoother; a bit more memory |
| Token bucket | Tokens refill steadily; each request spends one | Allows bursts up to the bucket size; very popular |

## How

**Design:**

1. The limiter runs as **middleware** in every app server (or at the API gateway).
2. State lives in **Redis**, shared by all servers. For a token bucket, store `tokens` and `last_refill` per key, and update both in one atomic script so two simultaneous requests can't both spend the last token.
3. Each key **expires** after inactivity, so memory doesn't grow forever.
4. Return `429` with `Retry-After`. Log limited requests; a sudden spike is a security signal.

**Scale check:** 10,000 requests/s means 10,000 Redis operations/s. One Redis node handles that comfortably; shard by key if you need more.

**Failure:** if Redis is unreachable, what then? For login (security), **fail closed**: refuse. For product browsing, **fail open**: allow, and alert, because blocking every customer is worse than letting a scraper through for a minute.

## Gotcha

Limiting by IP address alone punishes the innocent: a whole college hostel or office can share one public IP. Prefer limits per signed-in user or API key, and use IP limits mainly for anonymous, sensitive endpoints like login.
