---
title: Load balancers and stateless servers
module: 1
minutes: 8
keyidea:
  - '**Scaling up** means a bigger machine; **scaling out** means more machines. Scaling out has no ceiling and survives one machine failing.'
  - A **load balancer** spreads requests across servers and stops sending to ones that fail health checks.
  - To scale out, keep app servers **stateless**. Sessions, uploads and data live in shared stores, not on one server's memory or disk.
reasoning:
  - kind: bug
    prompt: |
      A team adds a second app server behind a load balancer. Now users are randomly logged out and their carts sometimes look empty. What is the likely cause?
    choices:
      - text: "The load balancer is broken."
        why: It's doing exactly its job, sending each request to whichever server is free.
      - text: "Sessions and carts are stored in each server's memory, so a request that lands on the other server finds nothing."
        correct: true
        why: |
          The servers are **stateful**. Request 1 logs you in on server A; request 2 goes to server B, which has never seen you. The fix is to move sessions and carts to a shared store (Redis or the database) so any server can handle any request.
      - text: "Two servers are too many for this traffic."
        why: More servers don't cause this by themselves. State kept on one server does.
    takeaway: |
      If any server must be able to handle any request, no server may keep anything important only to itself.
video:
  why:
    - show: "One till, long queue"
      say: "It's Diwali week, the supermarket's packed, and there's one till open. You can hire the fastest cashier in the country, or you can open ten tills. And the person at the door who says, till number four, please? That's a load balancer."
    - show: "One server is not enough"
      say: "One server eventually runs out of room. And when it restarts for an update, the whole product is down. You need more than one."
  how:
    - show: "Up or out"
      say: "You can scale up, with a bigger machine, or out, with more machines. Scaling out has no ceiling, and losing one machine is survivable."
    - show: "A load balancer"
      say: "A load balancer sits in front, spreads requests across servers, and stops sending traffic to any server that fails its health check."
    - show: "Stateless servers"
      say: "But it only works if servers are interchangeable. Keep sessions in Redis, files in object storage, data in the database. Otherwise users get logged out whenever a request lands on a different server."
    - show: "Any till will do"
      say: "But it only works if any till will do. Suppose your basket was locked inside till four, and till four closes. You're stuck. So don't leave anything at the till."
  recap:
    - show: "Interchangeable servers"
      say: "To scale out, any server must be able to handle any request."
    - show: "State lives in shared stores"
      say: "And that means no server keeps anything important only to itself."
    - show: "Turn one off"
      say: "A good test is to turn one server off, on purpose, on a quiet afternoon. If no customer notices, you did it right."
---
## Why

One server eventually runs out of CPU or memory, and when it crashes or is restarted for an update, the whole product is down. You need more than one. But putting several servers behind one address raises two questions: who decides which server gets each request, and does it matter which one gets it?

```guess
q: "You have three servers, and users keep getting logged out. Why?"
options:
  - "Too few servers"
  - "The login is stored on only one of them"
  - "Wrong passwords"
answer: 1
why: "The next request lands on a different server that doesn't know the user. Keep sessions in a shared place."
```

## What

- **Vertical scaling (scale up):** a bigger machine. Simple, but there's a largest machine you can buy, and it's still one point of failure.
- **Horizontal scaling (scale out):** more machines doing the same job. No real ceiling, and losing one is survivable.
- A **load balancer** sits in front of the servers and spreads requests among them (round robin, or "least busy"). It runs **health checks** and stops sending traffic to a server that fails them.

## How

Scaling out only works if servers are **interchangeable**. That means app servers must be **stateless**: they don't keep anything a later request will need.

| State | Where it must live instead |
|---|---|
| Logged-in sessions | Redis or the database (or a signed token the client sends) |
| Shopping carts | The database or Redis |
| Uploaded files | Object storage (like Amazon S3), not the server's disk |
| Data | The database |

With stateless servers you can add servers at a sale, remove them at night, and replace a broken one without anyone noticing. The state now lives in a few shared systems (database, cache, object storage), and scaling *those* is the hard part, which is the next module.

## Gotcha

"Sticky sessions" (the load balancer sends a user back to the same server every time) look like an easy fix for stateful servers. They work until that server dies or restarts and its users lose everything. Treat them as a stopgap, not a design.
