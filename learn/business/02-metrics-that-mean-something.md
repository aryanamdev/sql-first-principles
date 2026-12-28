---
title: "Metrics that mean something"
module: 1
minutes: 10
keyidea:
  - "A metric is defined only when it says **who or what is counted, over which period, with what excluded**."
  - "The **north star** is the one outcome that shows customers getting value. **Input metrics** are the levers a team can pull to move it."
  - "Every rate has a **denominator**. When a rate moves, check both halves. When a metric becomes a target, expect people to game it."
reasoning:
  - kind: bug
    prompt: "A support team is rewarded for \"tickets closed per day\". The number doubled in a month, yet customer complaints went up. What most likely happened?"
    choices:
      - text: "Customers became harder to please."
        why: "Possible, but it does not explain why closures doubled exactly when they were rewarded."
      - text: "Agents close tickets quickly without solving them, and customers open new ones."
        correct: true
        why: "This is Goodhart's law. The target rewarded closing, not solving. A guardrail like \"reopened within 7 days\" would have shown it at once."
      - text: "The dashboard is counting wrongly."
        why: "The count is right. It measures the wrong thing."
    takeaway: "When you reward a number, also watch the thing you would hate to lose while chasing it."
video:
  why:
    - show: "Two dashboards, one word"
      say: "It's a Monday meeting. Marketing says we've got fifty thousand active users. Product says it's thirty two thousand. Voices get a little louder. And after twenty minutes, somebody finally asks, hang on, what do we mean by active?"
    - show: "The number was never the problem"
      say: "Marketing counted anyone who opened the app. Product counted anyone who did something in it. Both right. They were answering two different questions, using the same word."
  how:
    - show: "Write it so a stranger could count it"
      say: "So a good definition is a sentence that a stranger could follow, and get the same number as you. Who counts? What did they have to do? In how many days? And who's left out?"
      points: ["Who: signed-up customers", "Did what: placed an order", "When: in the last 28 days", "Not counted: staff and test accounts"]
    - show: "One star, a few levers"
      say: "A company needs one number that says, people are getting something good from us. We call it the north star. But you can't push it directly. What you can push are the smaller things underneath, like how quickly we deliver."
      points: ["North star: orders delivered on time each week", "Lever: riders per area", "Lever: time to pack", "Lever: items in stock"]
    - show: "Always look underneath the line"
      say: "Now, conversion went up from four percent to five. Champagne? Wait. Did more people buy? Or did fewer people visit? If the adverts stopped and the window shoppers went away, the percentage goes up while the business shrinks."
      points: ["Last week: 400 buyers of 10,000 = 4%", "This week: 300 buyers of 6,000 = 5%", "The rate rose", "The business shrank"]
    - show: "Be careful what you ask for"
      say: "And then there's Goodhart's law. The moment you reward a number, people find the shortest way to it. Pay a call centre for short calls, and you'll get wonderfully short calls. They'll be hanging up on people."
  recap:
    - show: "Would it change what we do?"
      say: "So here's a quick test for any number on a dashboard. If it doubled tomorrow, would anyone do anything differently? If not, it's decoration."
    - show: "Ask the boring question first"
      say: "And in your next meeting, be the person who asks, sorry, how are we defining that? It feels small. It's one of the most useful things you'll ever say."
---
## Why

Two teams with the same word and different definitions will argue forever, and both will be right. Most "the data is wrong" complaints are really two definitions meeting for the first time.

```guess
q: "Conversion rose from 4% to 5%. Did sales go up?"
options:
  - "Yes, by a quarter"
  - "You can't tell without the number of visitors"
  - "No"
answer: 1
why: "5% of 6,000 visitors is 300 sales. 4% of 10,000 is 400. A rate can rise while the business shrinks."
```

## What

A **metric definition** answers four questions:

| Part | Example: weekly active customers |
|---|---|
| Who | Signed-up customers |
| Did what | Placed at least one order |
| When | In the last 7 full days, India time |
| Except | Staff, test accounts, fully refunded orders |

A **north star metric** captures the value customers get, like "orders delivered on time per week". **Input metrics** are what teams can act on: rider coverage, packing time, stock availability.

A **vanity metric** goes up whatever you do, like total sign-ups ever. It never falls, so it can't warn you.

## How

**Ratios.** Always look at both halves:

- Last week: 400 buyers from 10,000 visitors = 4%.
- This week: 300 buyers from 6,000 visitors = 5%.

The rate rose and the business shrank, because low-intent visitors stopped coming.

**Goodhart's law:** when a measure becomes a target, it stops being a good measure. Protect yourself with a **guardrail**: pair "average call time" with "problems solved on the first call".

Checklist before a metric goes on a dashboard:

1. Could a stranger compute the same number from the definition?
2. Can it go down?
3. Who would do what if it moved?
4. How could someone game it, and which guardrail would show that?

## Gotcha

Averaging percentages is usually wrong. A city with 10 orders and a city with 10,000 should not count equally. Add up the numerators, add up the denominators, then divide.
