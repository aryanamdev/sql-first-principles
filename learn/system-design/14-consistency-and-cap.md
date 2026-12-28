---
title: Consistency and the CAP trade-off
module: 2
minutes: 10
keyidea:
  - '**Consistency** asks whether every reader sees the latest write. **Availability** asks whether every request gets an answer.'
  - During a **network partition** (machines can't reach each other), a system must choose to stay consistent *or* stay available. That is the **CAP** trade-off.
  - Choose per feature. Money and stock lean to consistency, while likes, views and feeds lean to availability, which is called **eventual consistency**.
reasoning:
  - kind: better
    prompt: |
      An event-ticketing app runs in two data centres. The link between them breaks for two minutes during a big sale. One seat is left. What should the system do with new purchases for that seat?
    choices:
      - text: "Let both data centres keep selling, and sort it out later."
        why: Both sides might sell the last seat. Two people turn up for one seat, which is the failure you most wanted to avoid.
      - text: "Only the data centre that owns that seat's inventory accepts purchases; the other shows 'try again shortly'."
        correct: true
        why: |
          Selling a seat twice is worse than a short delay, so this feature chooses **consistency**. One side refuses (less available) so the answer stays correct. A like counter could do the opposite: accept likes on both sides and merge the counts later.
      - text: "Shut down both data centres until the link is fixed."
        why: That gives up availability everywhere, including for features that could have kept working.
    takeaway: |
      CAP isn't chosen once for a whole system. Decide for each kind of data what's worse, a stale answer or no answer.
video:
  why:
    - show: "Two branches, one phone line"
      say: "Two bank branches share one account book, over the telephone. Then the line goes dead. A customer walks in and wants to take out everything she has. Do you say yes, and hope? Or do you say, sorry, come back later?"
    - show: "When copies cannot talk"
      say: "With one database, everyone reads the same data. But when copies live in different places and the network between them breaks, the system faces a hard choice."
  how:
    - show: "Consistent or available"
      say: "Either keep answering, possibly with old data. That's availability. Or refuse until it's sure. That's consistency. During a network split, you can't have both. That's the CAP trade-off."
    - show: "Decide per feature"
      say: "So decide per kind of data. Selling the last concert seat twice is a disaster, so inventory chooses consistency. A like count that's off by a few is fine, so it stays available and catches up later."
    - show: "Eventual consistency"
      say: "That catching up is called eventual consistency. Copies may disagree for a while, then converge. Usually in milliseconds, but design for the slow case too."
    - show: "Most of the time, there's no split"
      say: "And don't imagine you're making this choice all day long. Most of the time, the phone line works fine. This is about deciding, calmly and in advance, what to do on the day that it doesn't."
  recap:
    - show: "Stale or silent"
      say: "For each kind of data, ask what's worse. A stale answer, or no answer."
    - show: "Money leans consistent"
      say: "And money and stock lean to consistency, while feeds and counters lean to availability."
    - show: "What would the user forgive?"
      say: "When you're unsure, think about the person. Would she forgive an old number? Or would she rather be asked to wait?"
---
## Why

With one database, everyone reads the same data. Once copies live on several machines, especially in several places, a hard question appears: when the copies can't talk to each other, should the system keep answering (possibly with old data) or stop answering until it's sure?

```guess
q: "The connection between two data centres breaks. What may the last concert ticket do?"
options:
  - "Not be sold until it's certain that it's still free"
  - "Be sold in both places, to be safe"
  - "Become cheaper"
answer: 0
why: "A seat sold twice is worse than a short wait. With a like counter you'd decide the other way round."
```

## What

- **Consistency (strong):** every read sees the most recent successful write, as if there were one copy.
- **Availability:** every request to a working machine gets a response.
- **Partition tolerance:** the system keeps running even when the network between its machines fails.

Networks do fail, so partitions are a fact of life. The **CAP theorem** says that *during* a partition you can't have both perfect consistency and perfect availability. You pick which one to give up, for that moment.

**Eventual consistency** is the common "available" choice: copies may disagree for a while, but if writes stop, they all converge to the same value.

## How

Decide per feature, by asking which failure hurts more:

| Data | Stale answer | No answer | Lean towards |
|---|---|---|---|
| Wallet balance, seat inventory | Double spend, double booking | "Try again" | Consistency |
| Order status shown to the user | Briefly confusing | Annoying | Consistency for the owner, eventual elsewhere |
| Like counts, view counts | Off by a few | Feature broken | Availability (eventual) |
| A social feed | Missing a post for seconds | Blank screen | Availability (eventual) |

Techniques you'll meet: a single **owner** (leader) per piece of data for consistency; **quorums** (a write counts once most copies confirm it); and merge rules for eventual data (add the counts, keep the latest timestamp).

A useful extension is **PACELC**: even when there's no partition, you trade **latency** against consistency. Waiting for distant copies to confirm makes every write slower.

## Gotcha

"Eventually consistent" has no time limit in the definition. In practice it's usually milliseconds, but under load or failure it can be minutes. Design the user experience for the slow case too, for example by showing a user their own change immediately even if other people see it a moment later.
