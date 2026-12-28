---
title: "Case study: design a URL shortener"
module: 4
minutes: 11
keyidea:
  - Work the routine. Requirements, estimates, simplest design, then fix the bottleneck.
  - A short code is just a **key**; the core is a key → URL lookup, read far more often than written.
  - Reads dominate, so **cache** hot links. Generating unique codes without collisions is the interesting part.
reasoning:
  - kind: better
    prompt: |
      How should the service create short codes like `dz.in/k3Xa9`?
    choices:
      - text: "Take a random 3-character code and hope it's unused."
        why: 3 characters of [a-z, A-Z, 0-9] give 62³ ≈ 238,000 codes. With millions of links, collisions become constant.
      - text: "Give each new link the next number from a counter and write that number in base 62."
        correct: true
        why: |
          A counter never repeats, so there are no collisions. Base 62 makes numbers short: 7 characters cover 62⁷ ≈ 3.5 trillion links. To avoid one counter becoming a bottleneck, each server can reserve a block of numbers at a time. (If you don't want codes to be guessable in order, shuffle the number before encoding.)
      - text: "Use the full SHA-256 hash of the URL as the code."
        why: Unique enough, but 64 characters long. That defeats the purpose of a short link.
    takeaway: |
      Unique ids come cheapest from something that never repeats, like a counter, encoded compactly.
video:
  why:
    - show: "A link too long to read out"
      say: "Have you ever tried to read a web address aloud to someone over the phone? Slash, question mark, percent, two, zero. You both give up. So someone made a small website, that turns long addresses into short ones."
    - show: "The hello world of design"
      say: "The URL shortener is the hello world of system design. Small enough to finish, but it touches requirements, estimation, storage, caching and unique ids."
  how:
    - show: "Requirements and estimates"
      say: "Make short links, and redirect fast. Say a million new links a day, about ten writes a second. But each link is clicked a hundred times. A thousand reads a second. Reads win by a hundred to one."
    - show: "The simplest design"
      say: "One table: code, and the long URL. Post a URL, get a code. Get the code, and the server redirects."
      code: |
        links(code PRIMARY KEY, url, created_at)
    - show: "Codes from a counter"
      say: "For codes, take the next number from a counter, and write it in base sixty two. Seven characters cover trillions of links, and a counter never repeats, so there are no collisions."
    - show: "Cache the reads"
      say: "And since reads dominate, put a cache in front. Popular links stay in memory, and most redirects never touch the database."
    - show: "What would you leave out?"
      say: "And notice what we didn't build. No analytics, no custom names, no expiry. They're good ideas. In an interview, mention them, and then say, I'd leave these for later. That's not laziness. That's judgement."
  recap:
    - show: "Let the numbers decide"
      say: "The ratio of reads to writes drove every decision."
    - show: "Unique ids, cheaply"
      say: "And unique ids come cheapest from something that never repeats, encoded compactly."
    - show: "Now redraw it"
      say: "Close this, take a blank page, and draw it from memory. One box at a time, and say why each box is there."
---
## Why

The URL shortener is the "hello world" of system design: small enough to finish, rich enough to touch requirements, estimation, storage, caching and id generation. Walk through it once and you have the shape of every design answer.

```guess
q: "A link shortener: what happens more often, creating links or clicking them?"
options:
  - "Creating"
  - "Clicking, perhaps 100 times as often"
  - "About the same"
answer: 1
why: "That's why everything is designed for fast reading, with popular links kept in memory."
```

## What

**Requirements** (agreed after asking):

- Functional: create a short link for a long URL; visiting the short link redirects to the long URL; links never expire.
- Non-functional: redirects must be fast (under ~50 ms on the server) and highly available; creating links can be a little slower.

**Estimates:**

- 1 million new links a day ≈ **~10 writes per second**.
- Each link visited ~100 times on average → 100 million redirects a day ≈ **~1,000 reads per second**, peaks of maybe 10,000.
- Storage: ~500 bytes per link × 1 million a day × 365 ≈ **~180 GB a year**.

Reads outnumber writes about **100 to 1**. That one fact drives the design.

## How

**1. Simplest design.**

```
POST /links {url}      → server makes a code, stores (code, url), returns dz.in/<code>
GET  /<code>           → server looks up code, replies 301/302 redirect to url
```

One table: `links(code PRIMARY KEY, url, created_at)`. The primary key makes lookups fast.

**2. Generate codes.** A counter encoded in base 62 (see the challenge below): short, and collisions are impossible.

**3. Fix the bottleneck: reads.** 10,000 lookups a second at peak is a lot for one database but trivial for a cache. Put Redis in front: `code → url`. Popular links stay hot; the hit rate will be very high because a few links get most clicks.

**4. Availability.** Several stateless app servers behind a load balancer, a primary database with replicas, and the cache. Any single machine can fail.

**5. Extras, if asked.** Click analytics: don't write a row per click inside the redirect; put click events on a **queue** and count them in the background, so redirects stay fast.

**Trade-offs to say out loud:** 301 (permanent) redirects let browsers cache the redirect and reduce load, but you lose click counts; 302 keeps every click visible to you at the cost of more traffic.

## Gotcha

A shortener is also a tool for hiding malicious links. Real ones check URLs against blocklists and rate-limit link creation. Interviewers love when you raise abuse before they do.
