---
title: Replication
module: 2
minutes: 9
keyidea:
  - '**Replication** keeps copies of the same data on several machines, for **read scaling** and **survival** if one machine dies.'
  - In **primary–replica** setups, writes go to the primary; replicas copy them and serve reads.
  - Copying takes time, so replicas can be **behind** (replication lag). A read right after a write may not see it.
reasoning:
  - kind: bug
    prompt: |
      A user updates their profile photo, the page reloads, and the **old** photo appears. A second reload shows the new one. The app writes to the primary database and reads from replicas. What's happening?
    choices:
      - text: "The write failed the first time and was retried."
        why: The new photo appears a moment later without any retry, so the write succeeded.
      - text: "Replication lag. The reload read from a replica that hadn't received the change yet."
        correct: true
        why: |
          Replicas copy changes from the primary a few milliseconds to seconds later. A common fix is **read-your-own-writes**: for a short time after a user changes something, send that user's reads to the primary (or wait until the replica has caught up).
      - text: "The browser cached the old image."
        why: Possible in general, but a cache wouldn't explain the second reload showing the new photo almost at once. The replica pattern fits exactly.
    takeaway: |
      Replicas trade freshness for scale. Decide which reads can be slightly stale and which must see the latest write.
---
## Why

The database is the heart of most systems, and two things threaten it: too many reads for one machine, and that one machine failing. Both have the same answer: keep **more than one copy** of the data.

## What

**Replication** means keeping the same data on several database servers.

The most common setup is **primary–replica** (also called leader–follower):

- One **primary** accepts all writes.
- Several **replicas** receive a stream of every change from the primary and apply it in order.
- Reads can go to any replica. Most apps read far more than they write, so this multiplies read capacity.
- If the primary dies, a replica is **promoted** to become the new primary (failover).

## How

Replication can be:

- **Synchronous:** the primary waits until a replica confirms each write before saying "done". No data is lost if the primary dies, but every write is slower, and a stuck replica can stall writes.
- **Asynchronous:** the primary says "done" immediately and replicas catch up shortly after. Fast, but replicas can lag, and if the primary dies, the last few writes may be lost.

Many systems mix them: one synchronous replica for safety, the rest asynchronous for reads.

The trade-off you must design around is **replication lag**:

| Read | Can it be slightly stale? | Send it to |
|---|---|---|
| A product page, a public feed | Yes | Replicas |
| "Did my payment go through?" | No | Primary |
| A user's own profile right after editing | No (for a few seconds) | Primary, then replicas |

## Gotcha

Replication protects against a machine dying, not against mistakes. If someone runs `DELETE FROM orders` by accident, every replica faithfully deletes too. You still need **backups** and point-in-time recovery.
