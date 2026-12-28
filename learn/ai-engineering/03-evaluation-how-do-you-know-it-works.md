---
title: "Evaluation: how do you know it works?"
module: 2
minutes: 11
keyidea:
  - "Build a **golden dataset** of real cases with known good outcomes. Without it, every change is a guess."
  - "Use code checks where you can, a **rubric** where you can't, and an **LLM as judge** only after comparing it with people."
  - "Do **error analysis**: read real traces, name the failures, count them and fix the most common one first."
reasoning:
  - kind: ai
    prompt: "A teammate reports: \"The AI judge gave our new prompt 4.6 out of 5, up from 4.3. Ship it.\" What do you ask first?"
    choices:
      - text: "Which model was used as the judge."
        why: "Useful, but it doesn't tell you whether the score means anything."
      - text: "How well the judge agrees with human ratings on our cases, and which cases got better or worse."
        correct: true
        why: "A small rise in an unchecked score may only reflect longer answers. The list of changed cases shows what really happened."
      - text: "Whether we can reach 5 out of 5."
        why: "Chasing a score that you haven't checked is Goodhart's law again."
    takeaway: "Before you trust the score, check the scorer."
video:
  why:
    - show: "It feels better"
      say: "You change the prompt. You try your favourite question. Ooh, that's better. You ship it. And the next day, three things that used to work are broken. You never tried those. You only tried your favourite."
    - show: "You wouldn't do that with code"
      say: "With ordinary code, you'd have tests. But how do you test something that gives a different answer each time, when there's more than one right answer? That's the question that every team with an AI product is struggling with. And if you're good at this, they'll want you."
  how:
    - show: "Fifty real questions"
      say: "Begin with a small box of real cases. Not invented ones. Real ones, from real people, with their spelling mistakes. Fifty will do. And for each one, write down what a good answer has to have. That box is your golden set, and you'll use it every day."
      points: ["Real questions, not invented", "Include the nasty ones", "Say what \"good\" must contain", "Start with 50"]
    - show: "Let code check what code can"
      say: "Then check what's easy with ordinary code. Is it valid? Is the order number right? Did it mention the refund time? Those checks are free, they're instant, and they're never in a bad mood."
    - show: "For the rest, a rubric"
      say: "But is it polite? Is it clear? For that you need a rubric, like a teacher marking essays. Don't ask, how good is it, from one to ten. Nobody knows what a seven is. Ask yes or no questions. Did it answer the question? Did it promise something that it shouldn't?"
      points: ["Not: rate it 1 to 10", "But: did it answer the question? yes/no", "Did it invent anything? yes/no"]
    - show: "A model marking a model"
      say: "You can ask another model to do the marking. It's quick, and it's cheap. But who marks the marker? So take fifty answers, mark them yourself, and see how often you agree. If you don't agree, fix the instructions before you trust it. And do know its weaknesses. It tends to like long answers."
      points: ["Mark 50 by hand", "Compare with the judge", "Fix the rubric until you agree", "Watch: it often likes long answers"]
    - show: "Just read them"
      say: "And now the most valuable hour of your week. Sit down with a hundred real conversations, and read them. For each one that went wrong, write a short note about why. Then sort those notes into piles. You'll find that one pile's much bigger than all the others."
      points: ["Read 100 real traces", "Note what went wrong", "Sort into piles", "Fix the biggest pile"]
  recap:
    - show: "Unglamorous, and it works"
      say: "Everyone wants to try the newest model. Hardly anyone wants to read a hundred conversations. That's why it's such an advantage."
    - show: "Add it to the box"
      say: "And each time something goes wrong in real life, put it in the box. So it can never go wrong in the same way again, without you knowing."
---
## Why

Outputs vary, and many different answers can be right, so "I tried it and it looked good" proves little. Without measurement, teams go round in circles: each fix breaks something nobody checked.

```guess
q: "What's the most reliable way to find out why an AI product annoys users?"
options:
  - "Read 100 real conversations and sort the failures into groups"
  - "Ask the model what it does badly"
  - "Look at the average rating"
answer: 0
why: "An average tells you that something is wrong, not what. Reading shows the pattern, and the biggest group tells you what to fix first."
```

## What

- **Golden dataset:** inputs with an expected answer, or with facts that the answer must or must not contain.
- **Rubric:** specific yes/no criteria.
- **LLM-as-judge:** a model that applies the rubric.
- **Trace:** the full record of a request: prompt, retrieved text, tool calls, answer.
- **Error analysis:** reading traces and grouping the failures.

## How

**A case**

```json
{
  "input": "money not back yet order 4412",
  "must_include": ["5 to 7 working days"],
  "must_not_include": ["tomorrow", "guarantee"],
  "tags": ["refund", "typos"]
}
```

**Layers, cheapest first**

1. **Code:** valid JSON, right order number, required phrases, length.
2. **Judge:** "Does the reply claim anything that isn't in the sources? Answer yes or no, and quote it."
3. **People:** a small random sample every week.

**Checking the judge** against human labels, on 50 answers:

| | Human: good | Human: bad |
|---|---|---|
| Judge: good | 36 | 6 |
| Judge: bad | 2 | 6 |

It agrees 84% of the time, which sounds fine. But it misses **6 of the 12** bad answers. Look at both kinds of mistake, not only at agreement.

**Error analysis:** from 100 traces, 31 failures: 17 wrong document retrieved, 8 ignored an instruction, 4 bad format, 2 other. Work on retrieval first.

**After launch:** follow user signals (rephrased questions, requests for a human, thumbs down), and add failures to the golden set.

## Gotcha

If you tune your prompt until all 50 cases pass, you've fitted those 50. Keep a second set that you look at rarely, and refresh both with new real cases.
