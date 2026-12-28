---
title: "Time and order"
module: 1
minutes: 10
keyidea:
  - "Clocks on different machines **disagree**, and they can jump. Never decide order between machines by timestamps alone."
  - "**Happened-before** is the order that matters: an event can only affect what comes after it, or what hears about it."
  - "**Logical clocks** (Lamport, vector) count events, not seconds. Vector clocks also reveal **concurrent** changes."
reasoning:
  - kind: bug
    prompt: "Two servers accept edits to a customer's address and keep the one with the later timestamp. Now and then a customer's newest address is replaced by an older one. Why?"
    choices:
      - text: "Customers type the old address again."
        why: "It fits some cases, but not a pattern across servers."
      - text: "One server's clock runs ahead, so its older edit carries a later timestamp and wins."
        correct: true
        why: "Timestamps from different machines aren't comparable at small gaps. Use a version number that must match when you save."
      - text: "The network delivers edits in the wrong order."
        why: "Order of arrival doesn't matter when you compare timestamps. The timestamps themselves are wrong."
    takeaway: "To know what came first, follow cause and effect, not clocks."
video:
  why:
    - show: "Whose watch is right?"
      say: "Two friends are arguing. I sent it first! No, I did! They compare their watches. Ten oh one, and ten oh two. So that's settled, isn't it? Unless one of the watches is three minutes fast. Which, of course, it is."
    - show: "Every computer has a cheap watch"
      say: "Each computer has its own little clock, and it drifts. We correct them over the network, but they're never exactly the same. And when it's corrected, the clock can even jump backwards. So your program might finish before it started."
  how:
    - show: "How that loses data"
      say: "And here's how it hurts. Two servers save the same record. We keep the newer one. But the server whose clock runs fast always looks newer. So her change wins, even when it was made earlier. And the other person's work is gone."
      points: ["Server A, clock 5 s fast: saves first", "Server B: saves second", "A looks newer", "B's change disappears"]
    - show: "What do we need to know?"
      say: "Let's step back. Do we really care what time it was? Usually not. What we want to know is, could this have caused that? If I reply to your message, then yours came first. No clock needed."
      points: ["I sent it, then you received it", "I read it, then I replied", "That order is certain"]
    - show: "Just count"
      say: "So let's throw away the clock, and count. Everyone has a number, starting from zero. Each time you do something, add one. When you send a message, put your number on it. And if you receive a bigger number than yours, jump ahead of it. That's all. That's Lamport's clock."
      points: ["Do something: add one", "Send: attach your number", "Receive: take the larger, add one"]
    - show: "And if neither knew?"
      say: "But sometimes neither of us knew about the other. We both edited at the same time. A single number can't show that. So keep one counter for each person. If mine's ahead in one place, and yours in another, then we were working side by side, and somebody has to merge."
      points: ["A has seen: A 2, B 1", "B has seen: A 1, B 2", "Each is ahead somewhere: concurrent"]
  recap:
    - show: "Don't sort by timestamps"
      say: "So when you see an order by updated at, across several machines, let a small bell ring. It'll be right nearly always. It's the nearly that will find you at three in the morning."
    - show: "Better still, let one decide"
      say: "And the simplest answer is often this one. Let a single machine hand out the numbers. One, two, three. If there's only one ticket machine, nobody argues about who came first."
---
## Why

"Which happened first?" sounds easy. Across machines, timestamps can give the wrong answer, and systems that keep "the latest" silently throw away real changes.

```guess
q: "Two servers save the same record. One has the time 10:00:01, the other 10:00:02. Which change came later?"
options:
  - "The one with 10:00:02"
  - "You can't be sure: their clocks may differ"
answer: 1
why: "Clocks on two machines are never exactly the same. For the order, use version numbers from a single place."
```

## What

- **Wall clock:** the time of day. It can jump forwards or backwards when corrected (NTP). Use it for showing to people.
- **Monotonic clock:** only moves forwards. Use it for measuring how long something took, on one machine.
- **Happened-before:** A comes before B if they're on the same machine in that order, or A sent a message that B received, or through a chain of these.
- **Concurrent:** neither came before the other.

## How

**Lamport clock:** one counter per node.

```
local event or send:   c = c + 1
receive (t):           c = max(c, t) + 1
```

If A happened before B, then `L(A) < L(B)`. The reverse isn't true: a smaller number doesn't prove that it came first.

**Vector clock:** one counter per node, in every message.

```
{A:2, B:1}  vs  {A:3, B:1}   first came before second (nowhere larger, once smaller)
{A:2, B:1}  vs  {A:1, B:2}   concurrent, so there's a conflict to resolve
```

**Practical choices**

| Need | Use |
|---|---|
| Order within one conversation or account | Sequence numbers from one owner |
| Order in one database | A sequence, or the commit order |
| Detect conflicting edits | Version numbers or vector clocks |
| Measure duration | Monotonic clock |

"Last write wins" is fine for things like "last seen". For a shopping basket or a document, it loses data.

## Gotcha

`end - start` with the wall clock can be negative or hours too long if the clock was corrected in between. Use `time.monotonic()` in Python, `performance.now()` in browsers or `System.nanoTime()` in Java.
