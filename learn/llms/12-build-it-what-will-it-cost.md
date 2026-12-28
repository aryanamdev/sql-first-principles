---
title: "Build it: what will it cost?"
module: 3
minutes: 12
keyidea:
  - "Cost = input tokens × input price + output tokens × output price. Output usually costs several times more per token."
  - "The bill is driven by what you repeat: long instructions, history, documents. **Caching** makes repeats much cheaper."
  - "Choose a model by **cost per solved task**, not by price per token."
code:
  - title: "a cost calculator"
    prompt: |
      Write `call_cost(tokens_in, tokens_out, price_in, price_out, cached=0)`. Prices are per **million** tokens. `cached` input tokens cost 10% of the input price.
    starter: |
      def call_cost(tokens_in, tokens_out, price_in, price_out, cached=0):
          return 0

      print("per call:", call_cost(3000, 300, 2, 10))
      print("per month:", 50_000 * call_cost(3000, 300, 2, 10))
      print("with cache:", 50_000 * call_cost(3000, 300, 2, 10, cached=2500))
    solution: |
      def call_cost(tokens_in, tokens_out, price_in, price_out, cached=0):
          fresh = tokens_in - cached
          return (fresh * price_in + cached * price_in * 0.1 + tokens_out * price_out) / 1_000_000

      print("per call:", call_cost(3000, 300, 2, 10))
      print("per month:", 50_000 * call_cost(3000, 300, 2, 10))
      print("with cache:", 50_000 * call_cost(3000, 300, 2, 10, cached=2500))
    tests: |
      assert abs(call_cost(1_000_000, 0, 2, 10) - 2) < 1e-9, "One million input tokens at $2 should cost 2."
      assert abs(call_cost(3000, 300, 2, 10) - 0.009) < 1e-9, "3,000 in and 300 out at $2/$10 should cost 0.009."
      assert abs(call_cost(3000, 300, 2, 10, cached=2500) - 0.0045) < 1e-9, "With 2,500 cached tokens it should cost 0.0045. The cached part replaces normal input; don't count it twice."
    hints:
      - "Divide by 1,000,000, because prices are per million tokens."
      - "Fresh input is `tokens_in - cached`."
      - "Cached tokens cost `price_in * 0.1`."
reasoning:
  - kind: better
    prompt: "Model A costs ₹0.40 per question and solves 80%. Model B costs ₹1.20 and solves 95%. Each unsolved question goes to a person and costs ₹30. Which is cheaper?"
    choices:
      - text: "A, because it costs a third per question."
        why: "Add the people: 0.40 + 20% × 30 = ₹6.40 per question."
      - text: "B: 1.20 + 5% × 30 = ₹2.70 per question, against ₹6.40 for A."
        correct: true
        why: "The cost of failures dwarfs the cost of tokens. That's common whenever a person has to step in."
      - text: "They cost the same."
        why: "The difference is ₹3.70 on every question."
    takeaway: "Count the cost of a solved problem, including the ones the model doesn't solve."
video:
  why:
    - show: "The taxi meter"
      say: "You'd never get into a taxi without a rough idea of the fare. Two kilometres, fine. Airport, hmm. But people launch AI features without any idea at all, and then they look at the meter after a month."
  how:
    - show: "Two meters"
      say: "There are two meters running. One for what you send, one for what it writes. And writing's the expensive one, usually around five times more. But you normally send much, much more than you get back. So look at both."
      points: ["What you send: cheaper per token", "What it writes: dearer per token", "But you send far more"]
    - show: "An example"
      say: "Say you've got a help bot. Each question sends three thousand tokens of rules and articles. The answer's three hundred. Fifty thousand questions a month. You can work that out in one line of Python, and you're about to."
    - show: "The part you repeat"
      say: "Now look at those three thousand. Most of them are the same rules, every time. You can tell the provider, keep that part ready. The first time costs a little extra, and after that, it's a small fraction. That's caching, and it's often the biggest saving there is."
      points: ["First time: a bit more", "After that: a tenth or less", "Only works if the beginning is identical"]
    - show: "Cheap and wrong is expensive"
      say: "And don't simply take the cheapest model. If it gets one in five wrong, and a person has to fix each one, that person's the most expensive part of your system. So count what a solved problem costs."
  recap:
    - show: "Before you build, not after"
      say: "Do this sum before you build. It takes five minutes, and it changes what you build."
---
## Why

A prototype costs a few rupees a day, so nobody notices. The same design with a hundred thousand users can cost more than the team. You can work it out in advance.

```guess
q: "A feature sends 4,000 input tokens and gets 200 output tokens. Output costs 5 times as much per token. Where does most of the money go?"
options:
  - "The input"
  - "The output"
  - "It's equal"
answer: 0
why: "4,000 × 1 against 200 × 5 = 1,000. Four fifths of the cost is what you send. Shortening the answer hardly helps; shortening or caching the context does."
```

## What

Claude API prices per million tokens, from Anthropic's documentation in **December 2026**. Check the current page before you decide.

| Model | Input | Output | For |
|---|---|---|---|
| Haiku 5.5 | from $0.10 | from $0.50 | High volume, simple |
| Sonnet 5.6 | $2 | $10 | Speed and intelligence |
| Opus 5.6 | $4 | $20 | Most demanding daily work |
| Fable 5.2 | $8 | $40 | Hardest reasoning, long tasks |

Also useful: batch processing at 50% off when you can wait, and cache reads at 10% of the input price or less.

## How

```
one call   = 3,000 × $2/1M + 300 × $10/1M = $0.006 + $0.003 = $0.009
per month  = 50,000 × $0.009 = $450
```

With 2,500 of the 3,000 input tokens read from the cache at 10%:

```
input = 500 × $2/1M + 2,500 × $0.20/1M = $0.0010 + $0.0005 = $0.0015
call  = $0.0045   →   $225 a month, half
```

**Cost per solved task** = (cost per call + share of failures × cost of a failure). A model that costs $0.002 more per call and prevents 5% of ₹40 support contacts pays for itself many times over.

## Gotcha

Retries, agents and long chats multiply calls. One "question" can be 15 calls, each sending the whole history again. Measure cost per **conversation**, not per call.
