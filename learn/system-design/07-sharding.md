---
title: Partitioning and sharding
module: 2
minutes: 9
keyidea:
  - '**Sharding** splits data across machines so each holds only part of it. It scales **writes and storage**, which replicas cannot.'
  - The **shard key** decides where each row lives. A good key spreads load evenly and keeps the data one request needs together.
  - Queries that cross shards (joins, totals, unique checks) get harder. Shard only when one machine truly isn't enough.
reasoning:
  - kind: better
    prompt: |
      A chat app is sharding its `messages` table across 16 database servers. The most common query is "show the latest 50 messages in conversation X". Which shard key is best?
    choices:
      - text: "The message's creation date."
        why: All of today's messages would land on one shard, which takes every write while the others sit idle. That's a **hot shard**.
      - text: "The conversation id (hashed)."
        correct: true
        why: |
          Every message in one conversation lives on the same shard, so the common query touches exactly one machine. Hashing the id spreads conversations evenly across all 16 shards.
      - text: "A random number."
        why: Load would be even, but showing one conversation would need to ask all 16 shards and merge the results, every single time.
    takeaway: |
      Choose the shard key from your most important query, and check that it spreads load evenly.
video:
  why:
    - show: "The exam hall"
      say: "Five thousand students can't sit in one hall. So you split them. Roll numbers up to a thousand in this hall, the next thousand in that one. And everyone can work out where to go, without asking anybody."
    - show: "Replicas are not enough"
      say: "Replicas multiply reads, but every replica still holds all the data, and every write still goes through one primary. When that's too much, you split the data itself."
  how:
    - show: "Split by a key"
      say: "Sharding puts different rows on different machines. The shard key decides where each row lives. Hash the user id, and users spread evenly across shards."
      code: |
        shard = hash(conversation_id) % 16
    - show: "Pick the key from your query"
      say: "Choose the key from your most important query. Messages in one conversation? Shard by conversation id, so that query touches exactly one machine. Shard by date, and today's shard takes every write."
    - show: "What gets harder"
      say: "The price: totals and joins across shards get slow, and uniqueness gets hard. So it's a one-way door."
    - show: "One hall overflows"
      say: "But suppose you'd split them by first letter instead. The hall for A is bursting, and the hall for Q has one person in it. How you split is everything. Pick badly, and you've got one busy machine and nine bored ones."
  recap:
    - show: "Splits writes and storage"
      say: "Sharding scales writes and storage, which replicas can't."
    - show: "Shard last"
      say: "And it adds lasting complexity. Try indexes, caching, replicas and archiving first."
    - show: "Put it off"
      say: "And truly, put it off as long as you can. It's much easier to split tomorrow than to put it back together."
---
## Why

Replicas multiply **reads**, but every replica still holds **all** the data and every write still goes through **one** primary. When the data no longer fits on one machine, or writes are more than one machine can take, you have to split the data itself.

```guess
q: "You split messages over machines by date. What happens today?"
options:
  - "All machines work equally"
  - "One machine takes every new message, the others are bored"
  - "Nothing"
answer: 1
why: "All new messages have today's date. If you split by conversation, the work is spread out."
```

## What

**Partitioning** splits a large table into parts. When those parts live on **different machines**, it's called **sharding**, and each part is a **shard**.

The **shard key** decides which shard a row belongs to:

- **Hash sharding:** `shard = hash(user_id) % number_of_shards`. Spreads load evenly. Range queries (all users created in March) must ask every shard.
- **Range sharding:** users A to F on shard 1, G to M on shard 2... Range queries are easy, but popular ranges become **hot shards**.
- **By tenant or region:** each big customer, or each country, on its own shard. Simple and natural for B2B products.

## How

Choosing a shard key, step by step:

1. **List the most important queries.** "All orders for this user", "messages in this conversation".
2. **Pick a key so those queries touch one shard.** `user_id` for a user's orders.
3. **Check the spread.** Does one key value (one huge customer, today's date) get far more traffic than others?
4. **Plan for growth.** Changing the number of shards means moving data. Techniques like **consistent hashing** or many small virtual shards make that cheaper.

What sharding makes hard:

- **Cross-shard queries:** a company-wide total must ask every shard and combine results.
- **Joins** across shards are slow or impossible; designs often copy (denormalise) data instead.
- **Uniqueness and transactions** across shards need extra machinery.

## Gotcha

Sharding is a one-way door that adds lasting complexity. A single well-tuned Postgres server handles terabytes and thousands of writes per second. Try indexes, caching, replicas and archiving old data first.
