---
title: What happens when you open a website
module: 4
minutes: 9
keyidea:
  - Opening a page is a chain, DNS lookup → connect (TCP) → secure (TLS) → HTTP request → server work → response → the browser builds the page.
  - Every link in the chain adds **latency**. Distance alone costs tens of milliseconds per round trip.
  - Speed-ups attack specific links. Caching removes requests, CDNs shorten distance, and fewer round trips cut waiting.
reasoning:
  - kind: fast
    prompt: |
      Your site's server is in Mumbai. Users in Mumbai load the homepage in 0.4 s; users in Toronto take 3 s. The server does the same work for both. What is the biggest cause, and the fix?
    choices:
      - text: "Toronto users have slower phones. Nothing to do."
        why: Phone speed might matter a little, but it doesn't explain a 7× gap for the same page.
      - text: "Distance: every round trip to Mumbai takes ~200 ms, and loading a page needs many. Serve files from a CDN near the user."
        correct: true
        why: |
          Light in fibre needs time to cross the world. Connecting, securing and fetching each file costs round trips, so a page with many files multiplies the delay. A CDN keeps copies of static files (images, scripts) in cities near users, cutting most round trips to a few milliseconds.
      - text: "The database is slow for Toronto users."
        why: The database doesn't know where users are. The server work is the same for both.
    takeaway: |
      Latency is distance times round trips. Shorten the distance (CDN) or cut the round trips (fewer files, caching).
video:
  why:
    - show: "Calling a friend of a friend"
      say: "You want to call someone, but you only know her name. So first you ask for her number. Then you call. Then you both say hello, can you hear me? And only then do you actually talk. Your browser does all of that, every time."
    - show: "The classic question"
      say: "What happens when you type a web address and press enter? It's one of the most common interview questions, because answering it well shows you understand how all the layers fit together."
  how:
    - show: "The chain"
      say: "First, DNS finds the server's address. Then the browser connects, and the two agree on encryption. Then it sends the request. The server does its work, and sends back the page."
    - show: "Then the browser builds it"
      say: "The browser reads the page, discovers it needs styles, scripts and images, fetches those too, and finally draws everything on screen."
    - show: "Distance costs time"
      say: "Every step needs round trips, and a round trip from India to North America takes about two hundred milliseconds. A page that needs many of them multiplies the wait."
    - show: "Attack one link"
      say: "So speed-ups attack one link at a time. A content delivery network puts files near the user. Caching avoids repeat downloads. Fewer files means fewer trips."
    - show: "Tell it like a story"
      say: "If you're asked this in an interview, don't recite a list. Tell it like a story. First it doesn't know the address, so it has to ask. Then it can connect. Each step happens because of the one before it."
  recap:
    - show: "A chain of steps"
      say: "Opening a page is a chain, and every link adds waiting."
    - show: "Measure first"
      say: "And before fixing a slow page, measure. It's usually one huge image or one slow call, not everything."
    - show: "Practise it once, out loud"
      say: "Say it out loud once tonight, to a friend, or to the wall. You'll find the exact spot where you get stuck, and that's the bit to read again."
---
## Why

"What happens when you type a URL and press enter?" is one of the most common interview questions for a reason. Answering it well shows you understand how all the layers, from networks to servers to browsers, fit together. And it's the map you use whenever a page is slow.

```guess
q: "You type an address and press Enter. What does the browser need first?"
options:
  - "The page"
  - "The server's IP address, which it asks DNS for"
  - "The images"
answer: 1
why: "Without an address, it doesn't know whom to talk to. Only then come the connection, encryption and the request."
```

## What

Typing `https://fetchly.in` and pressing enter starts a chain:

1. **DNS lookup:** the browser asks "what's the IP address of fetchly.in?" (often answered from a nearby cache).
2. **TCP connection:** the browser and server agree to talk (one round trip).
3. **TLS handshake:** they agree on encryption keys so nobody in between can read the traffic (one or two more round trips).
4. **HTTP request:** `GET /`.
5. **Server work:** the server runs code, maybe queries a database, and builds a response.
6. **Response:** HTML comes back.
7. **The browser builds the page:** it reads the HTML, discovers it needs CSS, JavaScript and images, requests those too, then draws everything on screen.

## How

Each step costs time, and the biggest cost is usually not computing but **waiting**:

- A **round trip** between India and North America takes about 200 ms just for light in fibre plus routing. Steps 2 to 4 need several round trips before the first byte of the page arrives.
- Then every extra file can need more requests.

So performance work targets the links:

| Problem | Fix |
|---|---|
| Users far from the server | **CDN**: copies of static files in many cities |
| Many files | Bundle and compress them; load less |
| Repeat visits re-download everything | **Browser caching** with the right headers |
| Server work is slow | Faster queries, caching on the server |
| Connection setup | Keep connections open and reuse them (HTTP/2, HTTP/3) |

## Gotcha

Measure before fixing. Browser developer tools (the Network tab) show exactly how long each step and each file took. Most "slow site" problems turn out to be one huge image or one slow API call, not the whole chain.
