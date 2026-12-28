---
title: "Thinking models and effort"
module: 2
minutes: 12
keyidea:
  - "Many current models can **think before they answer**: they write working notes that improve hard tasks."
  - "Thinking costs time and output tokens. **Effort** says how much of it you want."
  - "Give a thinking model a clear goal and a way to check itself, rather than a list of tiny steps."
reasoning:
  - kind: tool
    prompt: "A nightly job labels 200,000 reviews as positive or negative. Someone sets the largest model to the highest effort \"to be safe\". What do you suggest?"
    choices:
      - text: "Leave it. Quality comes first."
        why: "You'd pay for thinking that this task doesn't need, and wait longer."
      - text: "Test a small model at low effort on 200 hand-labelled reviews, and keep it if it's accurate enough."
        correct: true
        why: "Simple judgements at high volume are exactly what small models are for. The test tells you whether you lose anything."
      - text: "Remove the labels."
        why: "That avoids the question."
    takeaway: "Choose the cheapest setting that passes your test, not the most impressive one."
video:
  why:
    - show: "Show your working"
      say: "Do you remember, show your working? You hated it. But something strange happened when you did it. You made fewer mistakes. Because writing down a step gives you something to stand on for the next one. Models are the same."
  how:
    - show: "It can only build on what's written"
      say: "Remember that it writes one piece at a time. If it has to answer straight away, the whole problem must be solved in one breath. If it can write notes first, each note becomes something that it can look back at."
      points: ["Answer at once: one breath", "Notes first: step by step", "Each step is there to look back at"]
    - show: "Now it's built in"
      say: "People used to type, think step by step. Many of today's models do that by themselves. They decide how much a question needs. What's two plus two? Hardly anything. Why does this test fail only on Mondays? Quite a lot."
    - show: "You set the effort"
      say: "And you can say how hard they should try. Low for sorting a thousand emails. High for a difficult bug. More effort means a better chance on hard things, and it takes longer, and costs more. So don't use a professor to sort the post."
      points: ["Low: simple, many, quick", "Medium: most work", "High: hard problems, long tasks"]
    - show: "Tell it what done looks like"
      say: "So how do you talk to a model like that? Don't write out every little step. Tell it what you're trying to achieve, what mustn't happen, and how it can check. Then let it find the way. Often it's better than yours."
  recap:
    - show: "The notes aren't a confession"
      say: "One warning. The notes look like an honest diary. They're useful, but they're not a guarantee of how it really got there. So check the result, not only the story."
---
## Why

A model produces one token at a time. On a hard problem, an immediate answer has to be right on the first try. Writing intermediate steps gives it room to work, and those steps become part of the text it can use.

```guess
q: "Which task gains the most from more thinking?"
options:
  - "Translating \"good morning\" into Hindi"
  - "Finding out why a payment total is wrong by ₹1 on some invoices"
  - "Sorting messages into \"refund\" or \"delivery\""
answer: 1
why: "Several facts have to be connected and checked. The other two are nearly immediate, and extra thinking adds cost and delay."
```

## What

- **Reasoning or thinking model:** trained to work through a problem before answering.
- **Adaptive thinking:** the model decides how much a request needs. On Claude's current Opus, Sonnet and Fable models it's always on (December 2026).
- **Effort:** a setting that shifts the balance between thoroughness and speed or cost. On the Claude API it's part of `output_config`.

## How

| Situation | Do |
|---|---|
| Simple, high volume | A small model or low effort |
| Everyday work | The default |
| It fails on hard cases | Raise the effort first, then try a stronger model |
| Long tasks with tools | High effort, plus a check it can run |

**Prompting a thinking model**

- Weak: "First list the variables. Then look at line 1. Then..."
- Better: "The total is sometimes ₹1 off. Find the cause, fix it without changing the public functions, and prove it with a test that failed before."

Thinking tokens are billed as output, and need room inside the output limit.

## Gotcha

More effort can make simple things worse: longer answers, needless caution, extra work nobody asked for. Measure on your own cases. The best setting is the lowest that passes.
