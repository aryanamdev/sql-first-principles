---
title: "HTTP: the language of the web"
module: 3
minutes: 10
keyidea:
  - "An HTTP request has a **method, path, headers and body**. A response has a **status, headers and body**."
  - "**Safe** methods don't change anything. **Idempotent** ones can be repeated without extra effect. `POST` is neither."
  - "**Caching headers** decide who may keep a copy and for how long. HTTP/2 and HTTP/3 change the transport, not the meaning."
reasoning:
  - kind: bug
    prompt: "An admin page has links like `/delete-user?id=7`, opened with `GET`. One morning, dozens of users are gone, and the logs show a browser extension that preloads links. What was the mistake?"
    choices:
      - text: "The extension is malicious."
        why: "It assumed `GET` is safe, which is exactly what HTTP promises."
      - text: "A `GET` changed data. Deleting should need a `POST` or `DELETE`, with a permission check and protection against forged requests."
        correct: true
        why: "Crawlers, previews and prefetchers follow links freely. Only requests that change nothing may be plain links."
      - text: "The ids should have been harder to guess."
        why: "The links were printed on the page. Guessing wasn't needed."
    takeaway: "Reading must never change anything. Everyone on the web relies on it."
video:
  why:
    - show: "It's only text"
      say: "People imagine something very complicated flying about when they open a page. So let me show you what's actually sent. Get, slash menu. Host, example dot com. That's it. It's a short note. You could write one by hand."
      code: |
        GET /menu HTTP/1.1
        Host: example.com
        Accept: text/html
  how:
    - show: "The verb says what you want"
      say: "The first word is a verb. Get means, show me. Post means, here's something new. Put, replace this. Delete, well, delete. And they come with manners. Asking to see something should never change it. So never make a link that deletes."
      points: ["GET: show me", "POST: here's something new", "PUT: replace it", "PATCH: change part of it", "DELETE: remove it"]
    - show: "The answer starts with a number"
      say: "And the reply begins with a number. Two hundreds, it worked. Three hundreds, look over there. Four hundreds, you've made a mistake. Five hundreds, I've made a mistake. If you learn nothing else, learn that last pair. It tells you whose bug it is."
      points: ["200: here you go", "301: it moved", "404: no such thing", "429: slow down", "500: my fault"]
    - show: "Notes on the envelope"
      say: "Then there are headers. They're like notes on the envelope. I speak Hindi. I'm logged in, here's my pass. This is a picture. And the most useful of all, you may keep this for one hour."
      points: ["Accept-Language: hi", "Authorization: Bearer …", "Content-Type: image/png", "Cache-Control: max-age=3600"]
    - show: "Has it changed?"
      say: "And there's a clever one for saving time. I already have version seven, has it changed? If it hasn't, the server just says, three oh four, keep yours. No need to send the entire thing again."
    - show: "Same words, faster road"
      say: "You'll hear of HTTP two and three. Don't worry. The words are the same. In the old one, requests waited behind each other. Two sends many at once on one connection. Three moves to UDP, so that one lost packet doesn't hold everybody up."
    - show: "When the server wants to talk first"
      say: "One thing is missing, though. The server can't speak until you've asked. For a chat, that's no good. So you ask once, can we keep the line open? That's a web socket. From then on, either side can talk whenever they like."
  recap:
    - show: "Watch it happen"
      say: "Open your browser's network tab, click on any line, and read the headers. Everything we've talked about is there. It's just notes, going back and forth."
---
## Why

Every web page, mobile app and API speaks HTTP. Most integration bugs are a wrong method, a misread status or a caching header nobody thought about.

```guess
q: "A server answers with status 503. Whose problem is it?"
options:
  - "Yours: the request was wrong"
  - "The server's: it can't answer right now"
  - "Nobody's, 503 means success"
answer: 1
why: "4xx points to the request, 5xx to the server. 503 often comes with a hint about when to try again."
```

## What

| Method | Purpose | Safe | Idempotent |
|---|---|---|---|
| `GET` | Read | Yes | Yes |
| `POST` | Create, or run an action | No | No |
| `PUT` | Replace | No | Yes |
| `PATCH` | Change part | No | Not guaranteed |
| `DELETE` | Remove | No | Yes |

| Status | Meaning |
|---|---|
| `200`, `201`, `204` | OK, created, OK with no body |
| `301`, `302`, `304` | Moved, temporarily elsewhere, not modified |
| `400`, `401`, `403`, `404` | Bad request, not logged in, not allowed, not found |
| `409`, `422`, `429` | Conflict, invalid data, too many requests |
| `500`, `502`, `503`, `504` | Server error, bad gateway, unavailable, gateway timeout |

## How

**Caching**

```
Cache-Control: public, max-age=31536000, immutable    app.3f9a1c.js, never changes
Cache-Control: no-cache                               keep it, but check before using
Cache-Control: private, no-store                      bank statement, never keep it
```

A check uses a fingerprint:

```
response:       ETag: "v7"
next request:   If-None-Match: "v7"
response:       304 Not Modified       (no body)
```

**Versions**

- **HTTP/1.1:** one request at a time per connection, so browsers open several.
- **HTTP/2:** many requests share one TCP connection. One lost packet still delays all of them.
- **HTTP/3:** runs over QUIC, on UDP, so a loss delays only the stream it belongs to. Connections start faster and survive switching from Wi-Fi to mobile data.

**WebSocket:** starts as an HTTP request with `Upgrade: websocket`, then stays open in both directions. If only the server needs to push, **server-sent events** are simpler.

## Gotcha

`no-cache` does not mean "don't cache". It means "check with me before using your copy". To forbid storing, use `no-store`.
