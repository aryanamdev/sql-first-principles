---
title: "Networks at scale: balancers, CDNs, latency"
module: 4
minutes: 9
keyidea:
  - "A **load balancer** spreads requests over healthy servers. Layer 4 works with connections, layer 7 understands HTTP."
  - "**Distance costs time** that no server can win back. A **CDN** moves copies closer to people."
  - "Give the whole request a **latency budget**, divide it between the steps and watch p95 and p99."
reasoning:
  - kind: fast
    prompt: "Users in India say your site is slow. The server is in the US and answers in 30 ms. A round trip takes 220 ms, and the page needs a new connection plus 4 requests, one after another. What helps most?"
    choices:
      - text: "Optimise the server from 30 ms to 10 ms."
        why: "It saves 20 ms per request, while each round trip costs 220 ms."
      - text: "Serve files from a CDN near users, and load the 4 things in parallel or as one."
        correct: true
        why: "About 6 round trips cost over 1.3 seconds. Making the trips shorter and fewer attacks the real cost."
      - text: "Buy a bigger server."
        why: "The server isn't busy. The distance is the problem."
    takeaway: "Count round trips before you count milliseconds of code."
video:
  why:
    - show: "The speed of light isn't fast enough"
      say: "Here's something you can't fix by working harder. Light in a cable takes around sixty milliseconds from Mumbai to London. And then the same coming back. You can buy the best server in the world. The answer still can't arrive any sooner than that."
    - show: "And it isn't one trip"
      say: "And opening a page takes several trips. One to say hello. One to agree on a secret. One to ask. So before your clever code has even started, the user has been waiting for a third of a second."
      points: ["Mumbai to London and back: ~120 ms", "TCP hello: 1 trip", "TLS: 1 trip", "The request: 1 trip", "Total: ~360 ms"]
  how:
    - show: "Move the shop closer"
      say: "So don't make the trip faster. Make it shorter. That's a CDN. Copies of your files, sitting in hundreds of cities. Someone in Pune gets the picture from Mumbai, not from Virginia."
      points: ["From Virginia: ~200 ms a trip", "From Mumbai: ~10 ms a trip"]
    - show: "One entrance, many counters"
      say: "When there are too many people for one server, you put someone at the entrance who sends each person to a free counter. That's the load balancer. And it keeps checking. Are you awake? Are you awake? If one doesn't answer, nobody gets sent there."
      points: ["Take turns", "Or: whoever is least busy", "Skip anyone who doesn't answer"]
    - show: "How much does she read?"
      say: "Some of them only look at the envelope. They're quick, and don't know what's inside. Others open it, and can say, ah, pictures, go over there, payments, go to that one. That's cleverer, and a little bit slower."
    - show: "Set a budget, like for a wedding"
      say: "Now treat time like money. You've got three hundred milliseconds for the whole thing. The network takes eighty. The database gets fifty. If somebody wants a new call that takes two hundred, well, who's giving up theirs?"
      points: ["Budget: 300 ms", "Network: 80", "App: 40", "Database: 50", "Other services: 80", "Spare: 50"]
    - show: "The slowest one wins"
      say: "And if your page needs ten things at once, it's only as quick as the slowest. If each is slow one time in a hundred, about one page in ten will be slow. That's why we care about the unlucky one percent. They're not so rare after all."
  recap:
    - show: "Count the trips"
      say: "So when something's slow, don't begin with the code. Count the trips. Can two of them become one? Can one be made shorter? Often that's worth more than a month of tuning."
    - show: "Look up from the code"
      say: "And that's networking. Next time a page opens in the blink of an eye, just think of everything that happened in that blink."
---
## Why

At small scale, code decides how fast you are. At large scale, distance, the number of round trips and the slowest dependency decide it. You can calculate those before building anything.

```guess
q: "Your server is in the US, your user in Pune. The server becomes twice as fast. How much faster is the page?"
options:
  - "Twice as fast"
  - "Hardly at all, if most of the time is spent travelling"
  - "Four times"
answer: 1
why: "A round trip of about 220 ms stays the same however fast the server is. Shorten the distance or make fewer trips."
```

## What

**Load balancers**

| | Layer 4 | Layer 7 |
|---|---|---|
| Sees | IP addresses and ports | URL, headers, cookies |
| Can | Forward connections very fast | Route by path, end TLS, retry |

Common rules: round robin, least connections, hashing by user. **Health checks** remove servers that stop answering.

**CDN:** servers in many cities keep copies of your files. On a miss, they fetch from your **origin**. They also end TLS nearby, which shortens even requests that can't be cached.

**Latency floor:** light in fibre covers about 200 km per millisecond. Real cables aren't straight, so Mumbai to London is roughly 110 to 130 ms for a round trip.

## How

A new HTTPS connection needs one round trip for TCP, one for TLS 1.3 and one for the request:

```
far origin (200 ms):  3 × 200 = 600 ms before the first byte
CDN nearby (10 ms):   3 × 10  = 30 ms, plus the work itself
```

**A latency budget** for "checkout opens in 300 ms at p95":

| Step | Budget |
|---|---|
| Network | 80 ms |
| Load balancer and app | 40 ms |
| Database | 50 ms |
| Other services, in parallel | 80 ms |
| Spare | 50 ms |

**Tail latency:** if a page needs 10 parallel calls and each is slow 1% of the time, the chance that at least one is slow is `1 - 0.99¹⁰`, about 10%.

Ways to save time: reuse connections, make calls in parallel, combine requests, cache near the user, and set timeouts so one slow dependency can't use the entire budget.

## Gotcha

A health check that only returns "OK" can pass while the server can't reach its database. But if the check **does** query the database, one slow database can remove every server at once. Check what this server needs, and treat shared dependencies separately.
