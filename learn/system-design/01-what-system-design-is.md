---
title: What system design is
module: 0
minutes: 8
keyidea:
  - System design is deciding **how the parts of a system fit together** so it meets its requirements at real scale.
  - Start with **requirements**. What it must do (functional) and how well (scale, speed, availability, cost).
  - Every design is a set of **trade-offs**. A good answer names them out loud.
reasoning:
  - kind: concept
    prompt: |
      In an interview you're asked to "design WhatsApp". You immediately start drawing servers, databases and queues. The interviewer looks unhappy. Why?
    choices:
      - text: "You drew too few servers."
        why: The number of boxes isn't the problem. You don't yet know what the boxes are for.
      - text: "You skipped the requirements. Without knowing the features and scale, no design can be judged right or wrong."
        correct: true
        why: |
          One-to-one chat for 1,000 users and group chat with media for 2 billion users are completely different systems. Asking "which features? how many users? how fast must messages arrive? can we ever lose one?" is the first and most important part of the answer.
      - text: "You should have started with the programming language."
        why: The language barely affects a system's design at this level.
    takeaway: |
      Design starts with questions. Requirements turn a vague prompt into a problem you can actually solve.
video:
  why:
    - show: "Cooking for four, cooking for four hundred"
      say: "You can make a lovely dinner for four. Now do it for four hundred. It isn't the same job, only bigger. You need people, a plan, and an answer for what happens when the gas runs out. That's what this course is about."
    - show: "One computer is easy"
      say: "One program on one computer is easy to reason about. Real products run on many machines, serve millions of people, and must keep working when parts of them fail."
    - show: "How do the pieces fit"
      say: "At that point, the hard question isn't how to write a function. It's how all the pieces should fit together. That's system design."
  how:
    - show: "Requirements first"
      say: "Start with requirements. What must it do? And how well? How many users, how fast, how much downtime is acceptable, how much can it cost?"
    - show: "The routine"
      say: "Then estimate the load. Draw the simplest design that works. Find what breaks first as traffic grows. Fix that one thing, and say the trade-off out loud. Repeat."
    - show: "Design WhatsApp"
      say: "Asked to design WhatsApp? Don't draw boxes yet. Ask. One to one, or groups? Media? How many users? Can a message ever be lost? The answers change everything."
    - show: "There's no right answer"
      say: "So if you're waiting for me to give you the correct design, I'm sorry. There isn't one. There's only, this fits, and here's what it costs us. Get comfortable saying the second half."
  recap:
    - show: "Questions before boxes"
      say: "Design starts with questions, not diagrams."
    - show: "Do not over-build"
      say: "And don't design for scale you don't have. Extra parts are extra things to build, run and break."
    - show: "Start with the smallest thing"
      say: "Next time you're given a big problem, draw one box. One server, one database. Then ask, what breaks first? You've started."
---
## Why

One computer running one program is easy to reason about. Real products run on many machines, serve millions of people, store years of data and must keep working when parts of them fail. At that point the hard question isn't "how do I write this function?" but "how should all these pieces fit together?". That's system design.

It's also one of the most-asked topics in engineering interviews, because it shows whether you can think beyond a single file of code.

```guess
q: "\"Design WhatsApp.\" What's the best first sentence?"
options:
  - "\"We'll need Kafka and Redis.\""
  - "\"Is it one to one or groups, and may a message ever be lost?\""
  - "\"I'd use microservices.\""
answer: 1
why: "The answers change the design completely. Boxes without requirements are only decoration."
```

## What

System design is choosing the **components** of a system (servers, databases, caches, queues, storage) and **how they connect**, so the system meets its requirements.

Requirements come in two kinds:

- **Functional:** what it must do. "Users can send a message." "Users can see their order history."
- **Non-functional:** how well it must do it.
  - **Scale:** how many users, requests per second, how much data?
  - **Latency:** how fast must it respond? (A search box: 100 ms. A monthly report: minutes is fine.)
  - **Availability:** how much downtime is acceptable? "99.9%" allows about 9 hours a year.
  - **Consistency:** must everyone see the same data immediately?
  - **Cost.**

## How

A reliable routine, for interviews and real projects alike:

1. **Clarify requirements.** Ask until the problem is concrete. Write down the numbers.
2. **Estimate.** Requests per second, storage per year, bandwidth (next lesson).
3. **Draw the simplest design that works.** Client → server → database. Really.
4. **Find the bottleneck.** What breaks first as load grows? The database? One slow call?
5. **Fix that bottleneck** with the right building block (cache, queue, replica, shard), and **say the trade-off** you're accepting.
6. **Repeat** until the requirements are met.

The rest of this course gives you the building blocks for step 5 and the judgement to pick between them.

## Gotcha

Don't design for scale you don't have. A startup with 10,000 users doesn't need 50 microservices; it needs one well-built server and a good database. Over-engineering is a real cost: more parts to build, monitor and break.
