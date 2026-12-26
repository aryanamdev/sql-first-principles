---
name: Tixly
tagline: Tickets for college fests, concerts and comedy shows across India. Quiet most days, a stampede when a big show goes on sale.
industry: Event ticketing
track: backend
role: Backend Engineer (SDE-1)
manager: { name: Neha Kulkarni, role: Engineering Manager }
---
Welcome to Tixly. You're joining as a **Backend Engineer**, and you report to me.

Here's what makes our system interesting: most days we sell a few thousand tickets. Then a famous artist announces a show, sales open at 12:00, and **half a million people** arrive in the same minute. Everything we build has to survive that minute.

How work arrives: product, support, finance and the founders bring problems. They describe symptoms ("the site is slow", "people got charged twice"), not designs. Your job is to find the real problem, make design decisions you can defend, check what our AI assistant suggests, and write a short **design note** the team can act on.

What you should know about our stack:

- One **Postgres** database (primary plus two read replicas) holds events, seats, orders and payments.
- Stateless **app servers** behind a load balancer; we add more for big sales.
- **Redis** is available for caching and counters.
- Payments go through a gateway (like Razorpay), which calls us back with a **webhook** when a payment succeeds.
- A **queue** for background jobs (emails, ticket PDFs).

Our AI assistant drafts designs quickly and confidently. Sometimes the design would fall over at 12:00:01. Catching that is part of your job.

Every ticket you close goes into your **proof of work**: the problem you framed, your design decisions, the AI flaw you caught, and your design note.
