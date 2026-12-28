---
title: Clients, servers and requests
module: 4
minutes: 9
keyidea:
  - The web is **clients** (your browser, an app) asking **servers** (programs on other computers) for things.
  - '**IP addresses** say where a computer is; **DNS** turns names like example.com into IP addresses.'
  - '**HTTP** is the language of the request: a method (GET, POST), a path, headers, and a response with a **status code** (200 OK, 404 Not Found, 500 Server Error).'
reasoning:
  - kind: concept
    prompt: |
      A user taps "Pay" and sees an error. The app's logs show the server returned **HTTP 503 (Service Unavailable)**. Where should you look first?
    choices:
      - text: "The user's phone: their internet must be broken."
        why: If their internet were down, the request wouldn't have reached a server to get a 503 back. A status code means the server answered.
      - text: "The server side: it was overloaded or a service it depends on was down."
        correct: true
        why: |
          5xx codes mean "the server failed". 503 specifically means it couldn't handle the request right now, usually overload or a dependency (like a database or payment bank) being down. 4xx codes, in contrast, mean the request itself was wrong.
      - text: "The app's button code: it must be sending the wrong path."
        why: A wrong path usually gives 404 (Not Found), a 4xx code.
    takeaway: |
      Status codes tell you which side to investigate. 4xx: the request was wrong. 5xx: the server failed.
video:
  why:
    - show: "You, the waiter, the kitchen"
      say: "You sit in a restaurant. You don't walk into the kitchen. You tell the waiter, the waiter goes in, and comes back with food. Or comes back and says, sorry, we're out of that. That's the whole web, honestly."
    - show: "When it breaks"
      say: "Almost every product talks over a network. And when it breaks, the app is slow, the payment failed, you need to know what that conversation looks like. Or you're guessing."
  how:
    - show: "Clients ask, servers answer"
      say: "A client, like your browser or an app, asks. A server, a program on another computer, answers. DNS turns a name like example dot com into an address the network understands."
    - show: "A request"
      say: "The language is HTTP. A request has a method, like get to read or post to create, a path, and headers. The server replies with a status code and a body."
      code: |
        GET /orders/1001
        → 200 OK  {"status": "delivered"}
    - show: "Status codes point the way"
      say: "The status code tells you whose problem it is. Four hundreds mean the request was wrong: not found, not allowed. Five hundreds mean the server failed."
    - show: "It doesn't remember you"
      say: "And here's a funny thing. The waiter forgets you every single time. Each request starts from nothing. That's why your app sends a little badge along each time, saying, it's me again."
  recap:
    - show: "Request and response"
      say: "The web is clients sending requests, and servers sending responses."
    - show: "Four hundreds and five hundreds"
      say: "And status codes tell you which side to investigate. Four hundred, the request. Five hundred, the server."
    - show: "Open the network tab"
      say: "Do this today. Open any website, open the developer tools, and click on network. Then reload. You'll see every one of those conversations, one line each. It's quite a moment."
---
## Why

Almost every product you'll build or analyse talks over a network: apps fetching data, payments going to banks, dashboards loading numbers. When it breaks ("the app is slow", "payment failed"), you need to know what the conversation looks like, or you're guessing.

```guess
q: "You get \"404\". Who has to do something?"
options:
  - "The server is broken"
  - "The address you asked for doesn't exist: check the request"
  - "Your internet is down"
answer: 1
why: "The 400s point to the request, the 500s to the server. The server was reachable, and it answered."
```

## What

- A **client** asks. Your browser, a mobile app, another program.
- A **server** answers. A program running on a computer somewhere, waiting for requests.
- An **IP address** (like `142.250.183.14`) is where a computer is on the internet, like a phone number.
- **DNS** is the internet's phonebook: it turns `example.com` into an IP address.
- **HTTP** is the language they speak. A request has:
  - a **method**: `GET` (read), `POST` (create), `PUT`/`PATCH` (change), `DELETE`,
  - a **path**: `/orders/1001`,
  - **headers**: extra information (who you are, what format you want),
  - sometimes a **body**: the data you're sending.

The server replies with a **status code** and usually a body:

| Code | Meaning | Whose problem |
|---|---|---|
| 200, 201 | OK, created | nobody's |
| 301, 302 | moved, go here instead | nobody's |
| 400, 401, 403, 404 | bad request, not signed in, not allowed, not found | the client's |
| 500, 502, 503 | server error, bad gateway, unavailable | the server's |

## How

One request, end to end:

```
GET /orders/1001 HTTP/1.1
Host: api.fetchly.in
Authorization: Bearer <token>

→  HTTP/1.1 200 OK
   Content-Type: application/json
   {"order_id": 1001, "status": "delivered"}
```

Data crosses the internet in small **packets** carried by **TCP**, which makes sure they all arrive and in the right order. On top of it, **TLS** encrypts the conversation; that's the "S" in HTTPS and the padlock in your browser.

## Gotcha

"The API is down" is rarely a full sentence. Is it every request or some? Every user or one city? 4xx or 5xx? Fast errors or timeouts? Each answer points somewhere different. Ask them before you start fixing.
