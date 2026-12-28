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
video:
  why:
    - show: "Front of the shop, back of the shop"
      say: "Think of a sweet shop. There's the counter, with the lights and the display. There's the kitchen behind it, where the work's done. And there's the store room, where everything's kept. Apps are built just like that."
    - show: "Only the tip"
      say: "When people say the app, they mean what's on their screen. That's only the visible tip. Knowing what lives where matters whether you build it, analyse it, or secure it."
  how:
    - show: "Three layers"
      say: "Most products have three layers. The frontend is what users touch. The backend holds the rules. The database keeps the data. They talk through APIs."
    - show: "Placing an order"
      say: "Tap place order, and the frontend sends the items. The backend checks who you are, looks up real prices, and charges the payment. The database saves the order in one transaction."
      code: |
        POST /orders  {items}
        → 201 Created  {order_id: 1001}
    - show: "Never trust the frontend"
      say: "And here's the rule that matters most. Anything checked only in the browser can be changed by the user. Prices, permissions and money are always decided on the backend."
    - show: "Changing the price tag"
      say: "Why not trust the counter? Because the customer's standing at it. If the price only exists on a tag, somebody will swap the tag. So the person at the till looks up the real price. Always."
  recap:
    - show: "Frontend, backend, database"
      say: "The frontend shows and collects. The backend decides. The database remembers."
    - show: "Decide on the server"
      say: "And anything that involves money or permission is enforced on the server, never only in the browser."
    - show: "Play detective"
      say: "Next time you use an app, try to guess. Which part of this is the counter, which is the kitchen, and what's sitting in the store room?"
---
## Why

When people say "the app", they mean the thing on their screen. But that's only the visible tip. Knowing what lives where is essential whether you're building it (which part do I change?), analysing it (where does this number come from?) or securing it (what can a user tamper with?).

```guess
q: "Where must an app check whether you're allowed to see an invoice?"
options:
  - "In the app on your phone"
  - "On the server"
  - "In the design"
answer: 1
why: "The user controls the phone. Only the server can really refuse."
```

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
