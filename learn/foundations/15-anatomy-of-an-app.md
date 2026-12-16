---
title: The anatomy of an app
module: 5
minutes: 9
keyidea:
  - Most products have three layers. The **frontend** is what users touch, the **backend** holds the rules, and the **database** keeps the data.
  - They talk through **APIs**, agreed request and response shapes, usually HTTP and JSON.
  - '**Never trust the frontend**: anything checked only in the browser can be bypassed. Rules and prices are enforced on the backend.'
reasoning:
  - kind: bug
    prompt: |
      An online store's checkout page calculates the price in the browser and sends `{"item": "headphones", "price": 1999}` to the backend, which charges whatever price it receives. What's wrong?
    choices:
      - text: "Nothing: the browser computed the right price."
        why: The browser computed it, but anyone can change what the browser sends. Browser developer tools make it a two-minute job.
      - text: "A user can edit the request and pay ₹1. The backend must look up the price itself."
        correct: true
        why: |
          The client is in the user's hands, so it can't be trusted for anything that matters. The backend should receive only the item id, fetch the price from its own database, and charge that. Day Zero's own checkout works this way: the price is set on the server.
      - text: "The request should use XML instead of JSON."
        why: The format doesn't matter. Trust does.
    takeaway: |
      The frontend is for showing and collecting. Decisions about money, permissions and rules belong on the backend.
---
## Why

When people say "the app", they mean the thing on their screen. But that's only the visible tip. Knowing what lives where is essential whether you're building it (which part do I change?), analysing it (where does this number come from?) or securing it (what can a user tamper with?).

## What

A typical product has three layers:

- **Frontend (client):** what runs on the user's device, like a website in the browser or a mobile app. It shows things and collects input.
- **Backend (server):** programs on the company's computers. They hold the business rules: who can do what, how prices are computed, what happens when an order is placed.
- **Database:** where the data lives: users, orders, payments.

They talk through **APIs** (Application Programming Interfaces): agreed shapes for requests and responses.

```
POST /orders          ← the frontend sends {"items": [{"sku": "milk", "qty": 2}]}
201 Created           ← the backend replies {"order_id": 1001, "total": 98}
```

Around them sit other services: payments (Razorpay), email/SMS, maps, analytics, AI models. Each is reached through its own API.

## How

Follow one action, "place order", through the layers:

1. **Frontend:** user taps "Place order". The app sends `POST /orders` with the items.
2. **Backend:** checks the user is signed in, looks up real prices and stock, computes the total, asks the payment service to charge.
3. **Database:** saves the order in a transaction, so either the whole order is saved or none of it is.
4. **Backend → frontend:** replies "201 Created, order 1001".
5. **Frontend:** shows "Order placed!"

Teams often split along these lines (frontend engineers, backend engineers, data engineers), but the best engineers understand the whole path, because bugs don't respect team boundaries.

## Gotcha

Data analysts: the numbers in a dashboard come from the **database**, written by the **backend**, often triggered by the **frontend**. When a number looks wrong, ask which layer recorded it and when. A "click" logged in the app and an "order" saved in the database are different events, and they won't always match.
