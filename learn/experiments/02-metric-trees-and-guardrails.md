---
title: "Metric trees and guardrails"
module: 1
minutes: 9
keyidea:
  - "Connect the company's goal to things a team can change: **goal, drivers, inputs**."
  - "A good input metric is something you can **move this quarter** and have reason to believe drives the goal."
  - "**Guardrails** are what mustn't get worse. Choose them before you start, with a limit."
reasoning:
  - kind: frame
    prompt: "A team wants more people to finish sign-up. They plan to remove the step that explains the monthly fee. Which guardrail matters most?"
    choices:
      - text: "Page load time."
        why: "Worth watching, but this change barely affects it."
      - text: "Cancellations and refund requests in the first month."
        correct: true
        why: "Hiding the fee can raise sign-ups while bringing in people who leave angry when they see it. That is exactly the damage this shortcut could do."
      - text: "Number of visitors."
        why: "The change happens after they arrive."
    takeaway: "For every target, ask how someone could cheat it, and watch that."
video:
  why:
    - show: "Increase revenue, said the boss"
      say: "On Monday, the boss says, this quarter, we have to increase revenue. Everybody nods. And then they go back to their desks, and do exactly what they were doing before. Because what does increase revenue mean, at ten past ten, on a Tuesday?"
  how:
    - show: "Keep asking, what makes that go up?"
      say: "So take the big number, and ask, what makes that go up? More customers, or more orders from each. And what makes people order again? Well, last time went smoothly. And what makes it go smoothly? It came on time, and nothing was missing. Now, that's something you can do on a Tuesday."
      points: ["Revenue", "← orders per customer", "← a good last order", "← on time, nothing missing"]
    - show: "A tree, with leaves you can touch"
      say: "You've just drawn a tree. The trunk is what the company cares about. The leaves are things that your team can really touch. If you can't touch it, go further down. If you can't explain how it leads to the trunk, you've wandered off."
    - show: "How do you know that branch is real?"
      say: "And be honest about the branches. We say, faster delivery means more orders. Does it? Have we seen that, or does it just sound right? Mark the ones that you've tested, and the ones you've only guessed. Your best experiments are sitting on the guesses."
      points: ["Solid line: we've tested it", "Dotted line: we believe it", "Test the important dotted ones"]
    - show: "The thing you mustn't break"
      say: "Now, the other side. You can make deliveries faster tomorrow. Tell the riders to go through red lights. Your number looks brilliant, and somebody gets hurt. So before you start, say what mustn't get worse. Those are your guardrails."
      points: ["Goal: faster delivery", "Must not rise: accidents", "Must not fall: rider pay per hour", "Must not rise: wrong items"]
    - show: "Give it a number"
      say: "And put a number on it. Not, keep an eye on complaints. Say, if complaints go up by more than half a percent, we stop. If you decide that afterwards, you'll always find a reason to carry on."
  recap:
    - show: "Three levels is enough"
      say: "Don't draw a tree with sixty leaves. Three levels, on one sheet of paper. If it doesn't fit, you haven't chosen yet."
    - show: "Ask it in your next meeting"
      say: "And in your next meeting, when someone suggests a project, ask, which leaf is this? It's a friendly question. And sometimes it saves a month."
---
## Why

A company goal is too far away to steer by, and a team's daily work can drift away from it. A metric tree connects the two, and shows which connections are only assumptions.

```guess
q: "A team is rewarded for faster deliveries. What might get worse?"
options:
  - "Nothing"
  - "Safety, wrong items, riders' pay"
  - "Only the weather"
answer: 1
why: "People find the shortest way to a target. Say beforehand what mustn't get worse, and measure it."
```

## What

```
Goal (outcome):     weekly customers with 2+ successful orders
                         │
Drivers:      new customers       repeat rate       order success
                                       │                 │
Inputs:                         reminder timing    on-time share, missing items
```

| Kind | Moves | Example |
|---|---|---|
| **Goal** | Slowly, many causes | Repeat customers |
| **Driver** | Within weeks | Order success rate |
| **Input** | Within days, by your work | Share of orders packed in 3 minutes |
| **Guardrail** | Must not get worse | Rider accidents, refund rate |

## How

1. Start with the goal, and ask "what has to be true for this to rise?" until you reach something your team controls.
2. Mark each link **tested** or **assumed**.
3. Choose one or two inputs for the quarter.
4. Add two or three guardrails with limits, for example "refund rate may rise by at most 0.3 points".
5. Review the links every quarter. If the input moved and the driver didn't, the link was wrong. That's useful to know.

**Where guardrails come from:** ask how a clever, lazy person would reach the target, and measure what that would damage.

| Target | Lazy way to reach it | Guardrail |
|---|---|---|
| More sign-ups | Hide the price | Refunds, cancellations in week 1 |
| Shorter support calls | Hang up | Repeat contacts within 7 days |
| More notifications opened | Send alarming ones | Notifications switched off |

## Gotcha

An input that correlates with the goal may not drive it. Customers who fill in their profile buy more, but making people fill it in may do nothing. Treat every link as a hypothesis until an experiment supports it.
