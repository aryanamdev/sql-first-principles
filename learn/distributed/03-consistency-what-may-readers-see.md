---
title: "Consistency: what may readers see?"
module: 2
minutes: 11
keyidea:
  - "**Linearizable** means it behaves like one copy. **Eventual** means copies agree if writes stop. Many useful levels lie between."
  - "**CAP:** during a network split, choose consistency or availability. **PACELC** adds: otherwise, choose latency or consistency."
  - "**Isolation levels** are about concurrent transactions. The common default, `READ COMMITTED`, allows surprises."
reasoning:
  - kind: frame
    prompt: "A shopping page shows price, stock, reviews and \"327 people viewed this\". Which consistency fits?"
    choices:
      - text: "Everything linearizable, to be safe."
        why: "The page would be slower and would fail more often, just to have an exact view count."
      - text: "Everything eventual, for speed."
        why: "Selling items you don't have, or charging another price than the one shown, costs real money."
      - text: "Show a slightly old price, stock and reviews, but check price and stock strictly at the moment of payment."
        correct: true
        why: "Browsing tolerates old data. The decision that costs money doesn't. Put the strictness where it matters."
    takeaway: "Choose consistency for each piece of data, at the moment it matters."
video:
  why:
    - show: "The result on the notice board"
      say: "The exam results are up. Your friend rings you. You passed, it's on the board! You run to the other board, by the library, and it isn't there. Did you pass? Of course. The second board just hasn't been updated. For five minutes, two true boards say different things."
    - show: "How long is that all right?"
      say: "For exam results, five minutes is annoying. For your bank balance, it's worse. For the number of likes on a photo, nobody would ever know. So the question isn't, is it consistent? It's, how much does this bother people?"
  how:
    - show: "The strictest promise"
      say: "At one end is the strictest promise. It behaves as if there were only one board. Once anyone's seen it, everyone sees it. That's easy to live with, and it's slow, because all the boards have to talk to each other first."
    - show: "The loosest promise"
      say: "At the other end, the loosest. Leave them alone, and sooner or later they'll all say the same. That's eventual consistency. Fast, always open, and sometimes a bit behind."
      points: ["Strict: like one copy", "In between: you always see your own changes", "Loose: they'll agree in the end"]
    - show: "The one you'll want most"
      say: "And there's a lovely one in between. You always see your own changes. I don't mind if you see my new photo ten seconds later. But if I don't see it, I'll think it's broken, and I'll upload it again."
      points: ["Read your own writes", "Never go back in time", "Often good enough"]
    - show: "When the line is cut"
      say: "Now cut the cable between the two boards. A student asks, did I pass? You can say, I'm not sure, come back later. Or you can read out what you've got, which may be old. There's no third option. That's the famous CAP theorem. People make it sound mysterious. It's just that."
      points: ["Network split? Refuse, or risk being out of date", "No split? Fast, or perfectly up to date"]
    - show: "Even inside one database"
      say: "And it isn't only about many machines. Even in a single database, two people working at once can confuse each other. Two doctors are on call. Each one checks, sees the other's there, and goes home. Both were right when they looked. And now there's nobody."
      points: ["Doctor A sees B on call, leaves", "Doctor B sees A on call, leaves", "Nobody is on call"]
  recap:
    - show: "Per feature, not per system"
      say: "So don't ask what kind of system you've got. Ask it for each thing on the page. The price, strict. The reviews, relaxed. The view count, who cares?"
    - show: "Ask the person"
      say: "And if you can't decide, ask someone who isn't an engineer. If this were ten seconds old, would you mind? They always know."
---
## Why

Copies of data make systems fast and hard to kill. The price is that copies can differ for a while. You need words for how much difference is allowed, so that you can choose on purpose.

```guess
q: "The connection between two copies of a database breaks. What's not possible?"
options:
  - "To keep answering"
  - "To refuse to answer"
  - "To always answer and always be up to date"
answer: 2
why: "That's the CAP theorem. As long as the split lasts, you choose one of the two."
```

## What

From strict to relaxed:

| Level | Promise |
|---|---|
| **Linearizable** | Behaves like one copy; once written, everybody sees it |
| **Causal** | You never see a reply before the message it answers |
| **Read-your-writes** | You always see your own changes |
| **Monotonic reads** | You never go back to an older version |
| **Eventual** | If writes stop, copies agree in the end |

**CAP:** when the network splits (P), a system must give up either consistency (C) or availability (A). **PACELC:** if Partitioned, choose A or C; **E**lse, choose **L**atency or **C**onsistency. The second half matters every day, because waiting for faraway copies takes time.

## How

**Isolation levels** inside one database:

| Level | Still allows |
|---|---|
| Read committed (default in Postgres) | Two reads in one transaction may differ |
| Repeatable read (a snapshot in Postgres) | Write skew |
| Serializable | None: as if transactions ran one by one |

**Write skew**, the two doctors: each transaction reads "2 on call" and updates a **different** row, so nothing collides. Fixes: use `SERIALIZABLE` and retry on failure, or lock the rows that you based the decision on with `FOR UPDATE`.

**Quorums:** with `N` copies, write to `W` and read from `R`. If `W + R > N`, every read overlaps with the latest write. For example N = 3, W = 2, R = 2.

**Read-your-writes with replicas:** after a user writes, send their reads to the primary for a few seconds, or until the replica has caught up.

## Gotcha

The C in ACID and the C in CAP are different things. In ACID, it means your rules hold (no negative stock). In CAP, it means that all readers see the latest write. A system can have one without the other.
