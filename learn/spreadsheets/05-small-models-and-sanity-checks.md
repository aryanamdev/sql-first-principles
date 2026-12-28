---
title: "Small models and sanity checks"
module: 4
minutes: 9
keyidea:
  - "Separate **inputs** (facts), **assumptions** (guesses) and **outputs** (results). Anyone should see at a glance which is which."
  - "Build **scenarios** by changing assumptions, not formulas, and find the one assumption that matters most."
  - "Add checks that shout: totals that must match, limits that must hold, and a rough estimate by hand."
reasoning:
  - kind: frame
    prompt: "A model says a new product will earn ₹4.2 lakh a month. It rests on six assumptions. What should you tell the decision-maker?"
    choices:
      - text: "\"It will earn ₹4,20,000 a month.\""
        why: "That turns six guesses into a promise."
      - text: "\"About ₹2 to 5 lakh. It depends mostly on repeat orders: below 20% it loses money, so let's test that first.\""
        correct: true
        why: "It gives the range, names the assumption that matters most and suggests a cheap way to check it."
      - text: "\"I can't say, because it depends on assumptions.\""
        why: "Every decision about the future does. The model's job is to show which ones matter."
    takeaway: "Don't present the answer. Present what has to be true for the answer to hold."
video:
  why:
    - show: "Should we open a second shop?"
      say: "Your aunt runs a small bakery, and she's thinking about a second one. She asks you, will it make money? You could say, I think so. Or you could open a sheet, and in half an hour show her what has to be true for it to work."
    - show: "A model is a careful guess"
      say: "That's all a model is. It isn't a prediction. It's a way of saying, if this and this are true, then that follows. The value isn't in the answer. It's in seeing what the answer depends on."
  how:
    - show: "Three boxes"
      say: "So make three boxes. In the first, things you know, like the rent. In the second, things you're guessing, like how many customers will come. And in the third, the results, which are only ever formulas. Never mix them up."
      points: ["Inputs: rent ₹40,000, price ₹60", "Assumptions: 70 customers a day", "Outputs: profit each month"]
    - show: "Good day, bad day, normal day"
      say: "Then ask what if. What if only fifty people come? What if it's ninety? You don't touch a single formula. You change one guess, and watch the profit move. Give her three versions. A bad month, a normal month, a good one."
      points: ["Bad: 50 a day", "Normal: 70 a day", "Good: 90 a day"]
    - show: "Which guess matters?"
      say: "Now wiggle each guess a little, one at a time. Make it ten percent worse. You'll find that most of them hardly matter, and one of them matters enormously. That's the one she should go and check, before she signs anything."
    - show: "Does it smell right?"
      say: "And last, does it smell right? Work it out roughly on the back of a receipt. Seventy people, sixty rupees, thirty days. About a lakh and a quarter coming in. If your sheet says twelve lakh, there's an extra zero somewhere."
  recap:
    - show: "Make it complain"
      say: "Build in a cell that complains. If the parts don't add up to the total, turn red. You won't remember to check it by hand in three months' time. The sheet will."
    - show: "Tell her what has to be true"
      say: "And when you show it to your aunt, don't say, it'll make fourteen thousand a month. Say, it works, as long as you get about sixty people a day. Do you think you can? Now she can really decide."
---
## Why

Many decisions come down to "does this add up?". A small model answers in an hour, shows its assumptions and lets people argue about the right thing: the guess, not the arithmetic.

```guess
q: "A model predicts a profit of ₹12,600.37 per month, based on a guess of 70 customers a day. How exact is that?"
options:
  - "To the paisa"
  - "Roughly: it's only as good as the guess"
  - "Not at all, models are useless"
answer: 1
why: "The formula is exact, the guess isn't. Show a range, and say how many customers it takes to break even."
```

## What

| Box | Contains | Rule |
|---|---|---|
| **Inputs** | Known facts: rent, price | Note the source |
| **Assumptions** | Guesses: customers per day | Label as guesses, one colour |
| **Outputs** | Results | Formulas only |

## How

Your aunt's second bakery, 30 days a month:

```
price per customer      60        input
ingredients per customer 24       input
rent + staff per month  63,000    input
customers per day       70        assumption

revenue   = 70 × 60 × 30      = 1,26,000
ingredients = 70 × 24 × 30    =   50,400
profit    = 1,26,000 - 50,400 - 63,000 = 12,600
```

**Break-even:** each customer leaves ₹36, so 63,000 ÷ 36 ÷ 30 is about **59 customers a day**.

**Scenarios:**

| | Bad | Normal | Good |
|---|---|---|---|
| Customers per day | 50 | 70 | 90 |
| Profit per month | -9,000 | 12,600 | 34,200 |

**Sensitivity:** 10% fewer customers cuts profit by ₹7,560, more than half. Ingredients 10% dearer cuts it by ₹5,040. So customer numbers are what to check first.

**Sanity checks to build in:**

- Do the parts add up to the total? `=IF(ABS(SUM(B2:B9)-B10)<1, "ok", "CHECK")`
- Is any quantity negative, or any share above 100%?
- Does a rough estimate by hand land nearby?

## Gotcha

A model that shows ₹12,600.37 looks precise, but it rests on a guess of 70 customers. Round the output to match the quality of the assumptions, and give the range.
