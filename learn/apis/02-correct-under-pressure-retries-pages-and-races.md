---
title: "Correct under pressure: retries, pages and races"
module: 1
minutes: 11
keyidea:
  - "**Idempotency keys** make a repeated `POST` safe: the same key returns the first result."
  - "**Cursor pagination** stays correct and fast while data changes. Offset pagination skips and repeats."
  - "For concurrent updates, use **atomic** database changes, or a **version check** that rejects stale writes."
reasoning:
  - kind: bug
    prompt: "Code does: read stock (1), check that it's above 0, then write stock = 0 and create the order. In a sale, two customers buy the last item. Why, and what's the fix?"
    choices:
      - text: "The database is too slow."
        why: "Speed makes the race rarer, not impossible."
      - text: "Both requests read 1 before either wrote. Use one atomic statement: `UPDATE ... SET stock = stock - 1 WHERE id = 5 AND stock > 0`, and check that one row changed."
        correct: true
        why: "The check and the change happen together, so the second request changes 0 rows and can say \"sold out\"."
      - text: "Check the stock twice before writing."
        why: "There's still a gap between the last check and the write."
    takeaway: "Between \"check\" and \"act\", anything can happen. Make them one step."
video:
  why:
    - show: "Did it work or not?"
      say: "You're paying for a train ticket. You press pay. The little wheel spins, and then, nothing. No internet. Did it go through? You don't dare press again. And you don't dare not to."
    - show: "That feeling is our job"
      say: "Taking away that feeling is what this lesson's about. Because the network will let you down, people will press twice, and two people will do the same thing in the same second. All on the same day."
  how:
    - show: "Give each attempt a ticket"
      say: "So when the app starts a payment, it makes up a random ticket number, and sends it along. If it has to try again, it sends the same number. And the server says, ah, I've seen this one, here's what happened last time. It doesn't charge you twice."
      points: ["First time: do it, remember the answer", "Same key again: return that answer", "Different body, same key: refuse"]
      code: |
        POST /payments
        Idempotency-Key: 6f1c-9a2e
    - show: "Page two has moved"
      say: "Next, pages. You're reading a list of orders, newest first. While you're on page one, three new orders arrive. Everything slides down by three. So when you open page two, you see three that you've already seen. And if something had been deleted, you'd miss one."
    - show: "Use a bookmark"
      say: "So don't count rows. Use a bookmark. Don't say, skip twenty. Say, give me the next twenty after this one. New ones at the top don't matter, because the bookmark's in the right place."
      points: ["Offset: skip 20, take 20: drifts", "Cursor: next 20 after order 981: steady"]
    - show: "The last seat"
      say: "And now the last seat. Two people look, both see one left, and both click. If you check first, and then sell, you've sold it twice. So do both in one move. Sell it, only if it's still free. The database will let exactly one of them win."
      code: |
        UPDATE seats SET sold_to = 7
        WHERE id = 14 AND sold_to IS NULL;
    - show: "Two people, one form"
      say: "And if two people are editing the same form? Give it a version number. I'm changing version five. Sorry, it's already version six, have another look. It's far kinder than quietly throwing away somebody's work."
  recap:
    - show: "Press it twice"
      say: "So test like an impatient person. Press everything twice. Turn off the wifi in the middle. Open it in two windows. That's where the real bugs are."
    - show: "One key, one bookmark, one version"
      say: "A ticket for retries, a bookmark for lists, and a version for edits. Three small ideas, and you've avoided most of the bugs that wake people up at night."
---
## Why

Requests get repeated, lists change while they're being read, and two users act at once. Code that ignores this passes every test and fails on the busiest day.

```guess
q: "You read page 1 of a list (newest first). Three new entries arrive. What do you see on page 2 with `OFFSET 20`?"
options:
  - "Exactly the next 20"
  - "Three entries that you've already seen"
  - "An error"
answer: 1
why: "Everything slid down by three. A cursor (\"after entry 981\") doesn't have this problem."
```

## What

| Problem | Tool |
|---|---|
| Client retries after a timeout | Idempotency key |
| Reading a long, changing list | Cursor pagination |
| Two requests change the same thing | Atomic update, or optimistic locking |

## How

**Idempotency keys**

```sql
CREATE TABLE idempotency (
  key text PRIMARY KEY, request_hash text NOT NULL,
  status int, response jsonb, created_at timestamptz DEFAULT now()
);
```

1. Insert the key. If it's new, go on. The primary key makes sure only one request wins.
2. If it exists and is finished, return the stored response.
3. If it exists and is still running, return `409`.
4. If the body differs from the first one, return an error: the key was reused by mistake.
5. Save the response in the **same transaction** as the work.

**Cursor pagination**

```sql
SELECT id, created_at, total FROM orders
WHERE (created_at, id) < ('2026-03-10 09:14:00', 981)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

With an index on `(created_at, id)`, page 1,000 is as fast as page 1. `OFFSET 20000` has to read and throw away 20,000 rows.

**Optimistic locking**

```sql
UPDATE documents SET body = 'new text', version = version + 1
WHERE id = 3 AND version = 5;      -- 0 rows changed means someone was faster
```

Over HTTP, send the version as an `ETag`, require `If-Match`, and return `412` when it's out of date.

## Gotcha

The client must create the idempotency key **once per intention**, before the first attempt. If it makes a new key for every retry, each retry looks like a new payment and the protection does nothing.
