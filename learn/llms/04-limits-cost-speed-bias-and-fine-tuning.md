---
title: "Limits: cost, speed, bias and fine-tuning"
module: 3
minutes: 9
keyidea:
  - "You pay for **input and output tokens**, and waiting time grows mostly with the **output**. Estimate both before you build."
  - "Models reflect the text they learned from. Test for **bias** on your own cases, and send only the data you're allowed to."
  - "**Fine-tuning** teaches style and format more reliably than facts. Try prompting and retrieval first."
reasoning:
  - kind: tool
    prompt: "A support bot gives outdated delivery prices. The prices change every month. A colleague suggests fine-tuning on the new price list. What do you recommend?"
    choices:
      - text: "Fine-tune every month."
        why: "It's slow, costs money, and facts learned this way aren't reliable. The old prices may still slip out."
      - text: "Look up the current price list when a question comes in, and put it in the prompt."
        correct: true
        why: "The answer is then based on a document you can update in seconds and check afterwards."
      - text: "Raise the temperature."
        why: "That only makes the answers more varied."
    takeaway: "Fine-tune for how it speaks. Retrieve for what it needs to know."
video:
  why:
    - show: "The demo was free"
      say: "The demo went beautifully. Ten questions, ten lovely answers, and everyone clapped. Then you launch, and a hundred thousand people arrive. And at the end of the month there's a bill, and somebody from finance is standing at your desk. She isn't clapping."
  how:
    - show: "Do the sum first"
      say: "So do the sum before, not after. How many words go in, how many come out, how many people, how many days. It takes two minutes. And notice that a long document you send along every time can cost you more than the answer does."
      points: ["Tokens in × price in", "Tokens out × price out", "× requests per day", "× 30 days"]
    - show: "Why it feels slow"
      say: "Then there's the waiting. It writes one piece at a time, so a long answer takes long. You've got two tricks. Ask for shorter answers. And show the words as they arrive. The total time's the same, but people don't mind waiting for something that's already begun."
      points: ["Shorter answers are faster", "Stream it, so it feels faster", "Use a smaller model for easy work"]
    - show: "It learned from us"
      say: "Now a more serious one. It learned from things that people wrote. And people aren't always fair. So if you use it to sort job applications, it can pick up old, unfair patterns, and apply them very politely, ten thousand times a day."
    - show: "Swap the name"
      say: "You can check for that. Take one application, and change only the name. Or the city, or the gender. Did the score change? Then you've got a problem, and you've found it before it hurt somebody."
      points: ["Same text, different name", "Did the answer change?", "Test on your own cases", "Keep a person in the decision"]
    - show: "Whose secret is it?"
      say: "And think before you paste. Would the person whose details these are be happy about it? Take out what isn't needed. Know where it goes, and how long it's kept. If you wouldn't email it to a stranger, stop for a second."
    - show: "Do we need our own model?"
      say: "And sooner or later, somebody says, let's train our own. Usually, no. Fine tuning's like sending a colleague on a writing course. She'll come back with your style. She won't come back knowing today's prices. For facts, give her the document."
      points: ["Wrong style, every time: fine-tuning may help", "Missing facts: give it the text", "Unclear task: fix the prompt first"]
  recap:
    - show: "Start small, measure, grow"
      say: "So begin with the cheapest thing that could work. Measure it. And only move up when you can show that it isn't good enough."
    - show: "What it's for"
      say: "It's a wonderful tool. It's fast, it's patient, and it's sometimes wrong. If you build things so that sometimes wrong is all right, you'll do very well with it."
---
## Why

A feature can work in a demo and still fail as a product, because it's too expensive, too slow, unfair to some users or careless with their data. All four can be checked early.

```guess
q: "A feature costs ₹0.42 per request. 50,000 requests a day. What does it cost per month?"
options:
  - "About ₹21,000"
  - "About ₹6.3 lakh"
  - "About ₹63 lakh"
answer: 1
why: "0.42 × 50,000 × 30 = ₹6,30,000. ₹21,000 is a single day. Do this sum before you launch, not after."
```

## What

**Cost** = input tokens × input price + output tokens × output price. Output tokens usually cost several times more than input tokens. Prices change often, so look up the current ones.

**Latency** has two parts: the time to the first token (grows with the input) and the time per token after that (grows with the output).

## How

**An estimate,** with made-up prices of ₹100 per million input tokens and ₹400 per million output tokens:

```
per request:  3,000 in × 100/1M  +  300 out × 400/1M
            = ₹0.30              +  ₹0.12           = ₹0.42
per month:    50,000 a day × 30 × 0.42              = ₹6.3 lakh
```

The input dominates. Cutting the context from 3,000 to 1,000 tokens saves ₹0.20 per request, almost half.

**Ways to save:** shorter context, shorter answers, **prompt caching** for the part that repeats, smaller models for easy cases, batch processing when nobody is waiting.

**Bias and privacy checklist**

1. Test pairs that differ only in name, gender, language or region.
2. Compare error rates between groups, not only the overall one.
3. Keep a human decision in hiring, credit, health and similar areas. The law may require it.
4. Remove personal data that isn't needed. Read the provider's terms on storage and training.

**Which tool for which gap?**

| Problem | First try |
|---|---|
| Doesn't understand the task | Better prompt, examples |
| Doesn't know your facts, or they change | Retrieval (RAG) |
| Knows it all, but format or tone keeps slipping | Fine-tuning |
| Too slow or expensive at scale | Smaller model, perhaps fine-tuned |

## Gotcha

Fine-tuning on a few hundred examples with small mistakes teaches the mistakes. It also has to be repeated when you change the base model. Build your test set first. Without one you can't tell whether tuning helped at all.
