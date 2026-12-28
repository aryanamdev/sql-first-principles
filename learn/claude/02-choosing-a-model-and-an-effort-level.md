---
title: "Choosing a model and an effort level"
module: 0
minutes: 11
keyidea:
  - "Models differ in ability, speed and price. Match them to the task, and test on **your** cases."
  - "**Effort** decides how thoroughly a model works. Raise it for hard tasks, lower it for simple ones."
  - "Models change every few months. Learn the **method** for choosing, not today's names."
reasoning:
  - kind: better
    prompt: "A support tool uses a large model for all requests. 70% of them ask \"where is my order?\". What do you suggest?"
    choices:
      - text: "Move everything to the smallest model."
        why: "The difficult 30% may suffer."
      - text: "Let a small model recognise the request type and answer the simple ones, and send the rest to the large model. Check both parts on real cases."
        correct: true
        why: "You pay for ability only where it's needed, and the simple answers get faster."
      - text: "Leave it."
        why: "You'd pay for a lorry to fetch the milk."
    takeaway: "Start small, test on your own cases, go up only when you have to."
video:
  why:
    - show: "Not every trip needs a lorry"
      say: "You're moving house, so you hire a lorry. Good choice. You're buying a pint of milk. Do you take the lorry? You could. It'd work. But you'd look for a parking space for twenty minutes. Models are like that."
  how:
    - show: "Small, middle, large"
      say: "There's normally a family. A small one that's quick and cheap. A middle one for most things. And a large one for the really difficult work. With Claude, those are called Haiku, Sonnet and Opus, and there's Fable, for the hardest and longest jobs."
      points: ["Haiku: fast, simple, many", "Sonnet: speed and brains", "Opus: demanding work", "Fable: hardest, longest tasks"]
    - show: "How hard should it try?"
      say: "And then there's a second knob. Effort. The same person can glance at something, or sit down with it for an hour. Low effort for sorting messages. High effort for that bug nobody's found in three weeks."
    - show: "Don't argue, test"
      say: "How do you choose? Not from a table on the internet. Take twenty things from your own work, where you know the right answer. Try the small one. If it gets them right, you're done. If not, go up a step."
      points: ["20 real cases", "Start small", "Good enough? Stop", "If not, go up a step"]
  recap:
    - show: "Names go out of date"
      say: "By the time you hear this, there may be new names. That doesn't matter. Twenty cases, start small, go up a step. That'll still work in five years."
    - show: "Write down when you tested"
      say: "And write a date next to it. This one was good enough, in December. Then in the summer, you'll know that it's time to look again."
---
## Why

The strongest model for everything is slow and expensive. The cheapest for everything makes mistakes that cost more than you saved. And today's ranking will be out of date in a few months.

```guess
q: "You have 50,000 product reviews to label as positive or negative. Where do you start?"
options:
  - "The strongest model, for safety"
  - "The smallest model, tested on 200 reviews that you've labelled yourself"
  - "Whichever model is newest"
answer: 1
why: "Simple decisions in large numbers are what small models are made for. The 200 labelled reviews show whether you lose anything. Often you don't."
```

## What

Claude's models, from Anthropic's documentation in **December 2026**:

| Model | Made for | Price per million tokens (in / out) |
|---|---|---|
| Haiku 5.5 | High volume, quick answers: classify, extract, route | from $0.10 / $0.50 |
| Sonnet 5.6 | Best mix of speed and intelligence | $2 / $10 |
| Opus 5.6 | Long coding and knowledge work; a good first choice if unsure | $4 / $20 |
| Fable 5.2 | Demanding reasoning, long independent tasks | $8 / $40 |

All four can read up to 1 million tokens at once. In the Claude app you pay for a plan, not per token, and larger models use up your limits faster. Which models you see depends on your plan.

## How

1. Collect 20 to 50 real cases with known good answers.
2. Start with the smallest model that could plausibly do it.
3. If it fails, first improve the prompt, then raise the effort, then move up a model.
4. Write down the result with a date.
5. Test again when a new model comes out.

Good systems **mix** models: a small one sorts the requests, a larger one handles the difficult ones.

## Gotcha

Public benchmarks measure someone else's tasks. A model that leads in maths olympiads may still write your support replies in the wrong tone. Your 20 cases beat any leaderboard.
