---
title: What engineers actually do
module: 0
minutes: 7
keyidea:
  - Engineering is solving a **real problem** under **constraints** (time, money, people, physics).
  - Every decision is a **trade-off**. "Best" only means something once you say best *for what*.
  - Code is the last step. Understanding the problem is most of the work.
reasoning:
  - kind: concept
    prompt: |
      A college canteen asks two students to "build an app for orders". Student A starts coding a mobile app the same evening. Student B spends two days at the counter watching how orders actually happen. Who is more likely to build something the canteen uses?
    choices:
      - text: "Student A, because shipping early always wins."
        why: |
          Shipping early helps only if you are shipping the right thing. A has guessed the problem; the guess might be wrong (maybe the real pain is the 1 pm rush, not ordering itself).
      - text: "Student B, because they found out what the real problem and constraints are before choosing a solution."
        correct: true
        why: |
          B may discover that 80% of orders happen in a 20-minute rush, that staff can't look at a phone while cooking, and that most students pay by UPI. Those facts decide the design. A screen at the counter might beat an app.
      - text: "Neither: they should first pick the best programming language."
        why: The language is a detail. It changes almost nothing about whether the canteen's problem gets solved.
    takeaway: |
      Engineers are paid to solve problems, not to write code. Watching the problem is often the most valuable engineering you do.
---
## Why

Ask ten students what an engineer does and most will say "writes code". Then they join a company and are surprised that their first month is spent in meetings, reading old documents and asking questions. That is not a detour. That *is* the job.

Code is cheap. A wrong solution, built well, is expensive: it costs the months spent building it, and the months spent undoing it.

## What

An engineer solves a **real problem** under **constraints**.

- **The problem** is what someone actually needs. It is rarely what they first ask for. "Build an app" usually means "orders are slow and we lose customers at lunch".
- **Constraints** are the limits you work inside: a deadline, a budget, a team of two, old phones, bad internet, a law about storing payment data.
- **Trade-offs** are the price of every choice. Faster usually costs money. Simpler usually costs flexibility. Cheaper usually costs reliability.

So there is no "best" design in general. There is only best *for this problem, under these constraints*.

## How

A working engineer moves through the same loop again and again:

1. **Understand.** Who has the problem? What happens today? What does success look like, as a number if possible?
2. **Find the constraints.** Time, money, skills, scale, rules.
3. **List options.** At least two. If you only have one idea, you haven't thought yet.
4. **Choose and say why.** Write down the trade-off you accepted.
5. **Build the smallest thing that tests the idea.** Then measure.
6. **Learn and repeat.**

This course, and every track on Day Zero, is built on that loop. In the job simulations you will notice the same shape: a vague request, a question you have to frame, data that fights back, and a decision at the end.

## Gotcha

"Constraints" are not excuses. They are information. A good engineer asks for them early ("how many users?", "what's the deadline?", "what happens if it's down for an hour?") because each answer removes whole families of wrong designs.
