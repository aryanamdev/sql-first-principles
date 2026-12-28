---
title: "Framing a vague question"
module: 2
minutes: 9
keyidea:
  - "Start with the **decision**: what will someone do differently depending on the answer?"
  - "Break the metric into a **tree** of parts that multiply or add up to it, then find the branch that moved."
  - "Write **hypotheses before queries**, each with the evidence that would prove it wrong."
reasoning:
  - kind: frame
    prompt: "A manager writes: \"Can you pull some numbers on refunds?\" What is the most useful reply?"
    choices:
      - text: "\"Sure, here are refunds by day, city, product and customer type.\""
        why: "It feels helpful, but you are guessing, and they now have to do the thinking."
      - text: "\"Happy to. What are you deciding, and by when? If it's about the refund policy, I'd start with refund cost by reason.\""
        correct: true
        why: "It finds the decision and the deadline, and offers a starting point, so the manager can simply say yes or correct you."
      - text: "\"Please raise a proper request with full requirements.\""
        why: "They may not know the requirements. Helping them find the question is part of the job."
    takeaway: "Find the decision first. It tells you which numbers matter and which you can skip."
video:
  why:
    - show: "Sales are down. Find out why."
      say: "It's ten in the morning, and a message arrives. Sales are down, can you look into it? That's all. No dates, no city, nothing. And your fingers are already moving towards the keyboard. Stop. Hands off for five minutes."
    - show: "Three hours later"
      say: "Because here's what happens otherwise. You pull twelve charts. You find eleven interesting things. And you send them all, and the reply says, thanks, but what should we do? You answered everything except the question."
  how:
    - show: "What will you do with it?"
      say: "So ask one friendly question first. What are you deciding? Maybe they're choosing whether to bring back a discount. Now you know precisely what to look at, and you've just saved yourself a day."
    - show: "Take the number apart"
      say: "Then take the number apart, like a clock. Sales are orders, multiplied by the size of each order. Orders are customers, multiplied by how often they buy. Keep going, until you find the one piece that actually moved."
      points: ["Sales = orders × order value", "Orders = customers × orders each", "Customers = new + returning", "Which one moved?"]
    - show: "Guess first, then look"
      say: "Before you run anything, write down two or three guesses. And next to each one, write what you'd expect to see if it's true. If it's the rain, the drop should only be in cities where it rained."
      points: ["Guess: heavy rain", "Then only rainy cities should fall", "Guess: checkout bug", "Then only one app version should fall"]
    - show: "Try to prove yourself wrong"
      say: "And be hard on your favourite guess. We all fall in love with the first idea. So go looking for the thing that would kill it. If it survives that, you can trust it."
  recap:
    - show: "Say it back"
      say: "The quickest win in this whole lesson? Say the question back before you start. So you want to know if we should bring back the discount, and you need it by Thursday? Watch how often they change it."
    - show: "A good question is half the work"
      say: "People think analysts are paid to find answers. But a clear question, asked at ten in the morning, is worth more than a beautiful chart at six in the evening."
---
## Why

"Can you look into sales?" is not a question. It has no decision, no period and no definition. If you start querying, you will find many true things and none of them will be useful.

```guess
q: "A manager writes: \"Sales are down, please check.\" What's the best first move?"
options:
  - "Open the database"
  - "Ask what they're deciding and compared with when"
  - "Send last month's report"
answer: 1
why: "Without the decision and the comparison, you'll find eleven interesting things and none that helps."
```

## What

**Framing** turns a vague request into something you can answer. Three tools do most of the work:

- **The decision question:** "What will you do differently depending on the answer?" If nothing changes, the work can wait.
- **The metric tree:** split the number into parts that recombine exactly.
- **Hypotheses:** specific guesses you can prove wrong.

```
sales
├── orders
│   ├── active customers (new + returning)
│   └── orders per customer
└── average order value
    ├── items per order
    └── price per item
```

## How

1. **Restate it** in one sentence: "Should we bring back the free-delivery offer in Pune, decided by Thursday?"
2. **Size the change.** Is it a real drop, or a normal Monday? Compare with the same weekday in past weeks.
3. **Walk the tree.** Suppose sales fell 12%, order value is flat, returning customers are flat, and new customers fell 40%. You have found the branch without touching the others.
4. **Write hypotheses with their fingerprints:**

| If this is the cause | Then we should see |
|---|---|
| Ad campaign ended | Drop starts that day, only in paid channels |
| Sign-up bug | Drop in one app version, across all channels |
| A competitor's launch | Drop in one city, new and old customers |

5. **Test the one that is cheapest to rule out first.**

## Gotcha

Don't stop at the first explanation that fits. A sign-up bug and an ended campaign both reduce new customers. Look for the evidence that separates them, not the evidence they share.
