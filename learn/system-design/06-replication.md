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
video:
  why:
    - show: "One copy of your notes"
      say: "It's the night before the exam, and there's one copy of the good notes. Forty people want to read them. What do you do? You go to the photocopy shop. That's replication."
    - show: "The heart of the system"
      say: "The database is the heart of most systems. Too many reads can overwhelm it, and if its one machine dies, everything stops. Both have the same answer: more than one copy."
  how:
    - show: "Primary and replicas"
      say: "In the common setup, one primary takes every write. Replicas copy each change and serve reads. If the primary dies, a replica is promoted to take over."
    - show: "Replication lag"
      say: "Copying takes time. Update your profile photo, reload, and you might read from a replica that hasn't caught up yet. You see the old photo."
    - show: "Choose which reads can be stale"
      say: "So decide which reads can be a little stale, like a product page, and which can't, like did my payment go through. Send those to the primary."
    - show: "And someone fixes a mistake"
      say: "Now someone corrects an answer in the original. The photocopies are still wrong until somebody updates them. That little delay is where most of the odd behaviour comes from."
  recap:
    - show: "Copies for scale and survival"
      say: "Replication gives you read scale and survival."
    - show: "Not a backup"
      say: "But it copies mistakes too. Delete a table by accident, and every replica deletes it. You still need backups."
    - show: "Read your own writing"
      say: "So here's a good rule to begin with. When someone has just changed something, show them the original. Everyone else can have the photocopy."
---
## Why

The database is the heart of most systems, and two things threaten it: too many reads for one machine, and that one machine failing. Both have the same answer: keep **more than one copy** of the data.

```guess
q: "You change your photo, reload, and see the old one. What probably happened?"
options:
  - "The upload failed"
  - "You read from a copy that hasn't caught up yet"
  - "The browser is broken"
answer: 1
why: "Copies are updated with a small delay. Right after a change, read from the primary."
```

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
