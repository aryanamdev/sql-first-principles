---
title: "Resources, verbs and clear answers"
module: 0
minutes: 9
keyidea:
  - "Model an API around **things** (resources) with stable addresses, and use HTTP methods for what you do to them."
  - "Return a **status code that tells the caller what to do next**, and one consistent error shape."
  - "**Validate at the boundary.** Check everything that comes in once, at the edge, so the inside can trust it."
reasoning:
  - kind: better
    prompt: "A payment fails because the card was declined. What should the API return?"
    choices:
      - text: "`200 OK` with `{\"success\": false}`."
        why: "Monitoring, retries and client libraries all read the status. They would think it worked."
      - text: "`500 Internal Server Error`."
        why: "That says your server broke, and invites the client to retry something that will fail again."
      - text: "`402` or `422` with a clear code such as `card_declined`."
        correct: true
        why: "It is a 4xx, so the caller knows that repeating the same request won't help, and the code lets them show the right message."
    takeaway: "The status code should tell the caller what to do next."
video:
  why:
    - show: "A menu you can't read"
      say: "You sit down in a restaurant and open the menu, and it says, do dish two. Process item. Execute lunch. You'd have no idea what to order. Plenty of programs offer other programs a menu exactly like that."
    - show: "A promise to strangers"
      say: "An API is a menu for other programs. The people who use it can't walk over to your desk and ask. And once they've built something on it, you can't quietly change it. So it's worth ten minutes of thought."
  how:
    - show: "Name the things"
      say: "So begin with nouns. What are the things here? Orders, customers, refunds. Each one gets an address. And then you've already got the verbs, from HTTP. Get it, create it, change it, delete it."
      points: ["GET /orders/42", "POST /orders", "PATCH /orders/42", "GET /customers/7/orders"]
    - show: "When it isn't a thing"
      say: "Sometimes it doesn't feel like a thing. Cancel an order, say. That's all right. Turn it into one. Create a cancellation. It's got a reason, a time and a person. And suddenly you've got a history, for free."
      code: |
        POST /orders/42/cancellation
        { "reason": "ordered twice" }
    - show: "Answers that help"
      say: "Then the reply. Don't ever say two hundred, everything's fine, and then hide an error inside. That's like a waiter smiling and nodding, when the kitchen's on fire. Use the code that tells them what to do now."
      points: ["201: created, here is its address", "400: fix your request", "401: log in first", "404: not here", "409: it clashes with something"]
    - show: "Say what's wrong, exactly"
      say: "And be kind when it's their mistake. Not, invalid input. Say, quantity must be at least one, and you sent zero. Somebody's going to read that at eleven at night, and they'll silently thank you."
    - show: "Check at the door"
      say: "And check everything at the door. Is it all there? Is it the right type? Is it sensible? Do it once, at the edge, and then everything inside can relax."
  recap:
    - show: "Write the menu first"
      say: "A good habit. Write the menu before you cook. Send an example of the request and the reply to whoever will use it, before you write any code. Changing a document takes a minute."
    - show: "Would you understand it?"
      say: "And then ask, could a stranger use this without asking me anything? If they could, it's a good one."
---
## Why

An API is used by programs written by people you'll never meet. Unclear names, misleading statuses and vague errors cost each of them hours. Changing it later breaks them.

```guess
q: "An API answers `200 OK` with `{\"error\": \"card declined\"}`. What's wrong with that?"
options:
  - "Nothing, the text explains it"
  - "Programs look at the status and think it worked"
  - "The text should be longer"
answer: 1
why: "Monitoring, retries and libraries go by the status code. The message must match it."
```

## What

**REST** in practice: resources with URLs, standard HTTP methods, and responses that carry everything the caller needs.

| Instead of | Prefer |
|---|---|
| `POST /createOrder` | `POST /orders` |
| `GET /getOrder?id=42` | `GET /orders/42` |
| `POST /orders/42/doCancel` | `POST /orders/42/cancellation` |
| `GET /orders/42/delete` | `DELETE /orders/42` |

Use plural nouns, keep nesting shallow (one level), and filter with query parameters: `/orders?status=paid`.

## How

**A useful error,** always the same shape:

```
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json

{
  "type": "https://api.example.com/errors/validation",
  "title": "The order is not valid",
  "status": 422,
  "errors": [
    { "field": "items[0].quantity", "message": "must be at least 1, got 0" }
  ]
}
```

This follows a standard, RFC 9457 (Problem Details).

**Validation at the boundary:**

1. **Shape:** required fields, types.
2. **Limits:** lengths, ranges, allowed values, maximum body size.
3. **Rules that need data:** does the product exist, is it in stock?

Reject unknown fields, or ignore them on purpose. Never pass them straight into the database: a caller could add `"is_admin": true`.

**Which code?** Ask what the caller should do. Fix the request (`400`, `422`), log in (`401`), stop trying (`403`, `404`), look at the current state (`409`), wait (`429`, `503`), or tell you (`500`).

## Gotcha

Never trust a price sent by the client. Accept product ids and quantities, and look up prices on the server. Validation can say that ₹1 is a valid number. It can't say it's the right one.
