---
title: "Running and reading experiments"
module: 2
minutes: 11
keyidea:
  - "Write a **hypothesis**: because we saw A, we think B will move C by D. Fix the size, the length and the decision in advance."
  - "Read results in order: **was it set up right, how big and how certain, guardrails, then segments**."
  - "When you can't randomise, use **difference in differences**, a staged rollout or an interrupted time series, and say what they assume."
reasoning:
  - kind: bug
    prompt: "A planned 50/50 test ends with 51,900 people in A and 48,100 in B. B shows 6% more orders per person. What should you do?"
    choices:
      - text: "Launch B. A 6% rise is large."
        why: "The split is far from what chance would give, so the groups may differ in ways that create the 6%."
      - text: "Don't trust the result yet. Find out why people are missing from B, fix it and run the test again."
        correct: true
        why: "With 100,000 people, chance rarely moves either group by more than about 300. Perhaps B loads slowly and impatient people leave before being counted, so only keen ones remain."
      - text: "Remove 3,800 random people from A to balance them."
        why: "Equal counts don't fix it. The people missing from B aren't random."
    takeaway: "Check that the experiment was fair before you ask who won."
video:
  why:
    - show: "Everyone was sure"
      say: "Picture a team with a new home page. It's beautiful. The designers love it, the boss loves it, and everybody's sure. They test it on half of the visitors. And it sells less. Quite a lot less. Imagine if they'd just launched it. They'd have blamed the weather."
  how:
    - show: "A guess with a reason"
      say: "So before you test, write a proper guess. Because we saw this, we think that changing that, will move this number, by about so much. If you can't write the because, you're just throwing things at the wall."
      points: ["Because: people leave when they see the fee", "We think: showing it earlier", "Will move: completed orders", "By: at least 2%"]
    - show: "Decide what you'll do"
      say: "And here's the part nobody does. Write down what you'll do with each result. If it's up, we launch. If it's down, we drop it. If it's flat? Have a think about flat, because flat is what you'll very often get."
      points: ["Up: launch", "Down: drop it", "Flat: keep the simpler one"]
    - show: "Before you look at the winner"
      say: "The results are in. Don't look at the winner yet. First, look at how many people were in each half. You wanted fifty fifty. If it's fifty two, forty eight, with a hundred thousand people, something's broken, and none of the rest can be trusted."
    - show: "Then size, and how sure"
      say: "Then, how big, and how sure? Orders up two percent, somewhere between a half and three and a half. Good. Is the bottom of that range still worth having? Then launch, and don't lose sleep over it."
      points: ["Split as planned?", "Effect: +2%", "Range: +0.5% to +3.5%", "Guardrails all right?"]
    - show: "Careful with the slices"
      say: "Then somebody says, but look at women over forty in Chennai! And yes, it's amazing in there. Slice it into thirty pieces, and one or two will always look amazing. It's a nice idea for the next test. It isn't a result."
    - show: "When you can't toss a coin"
      say: "Now, sometimes you can't split people. You've put up a billboard in Pune. Everyone in Pune sees it. So find a city that usually moves the same way, like Nashik. Pune went up by twelve. Nashik went up by five, without any billboard. So the billboard did about seven."
      points: ["Pune, with billboard: +12", "Nashik, without: +5", "Difference: about +7", "If they normally move together"]
    - show: "And say what you assumed"
      say: "But that only works if the two would've moved together without it. So look back over the last year. Did they? Show people that chart as well. If they didn't, be honest, and say that you can't tell."
  recap:
    - show: "Losing is the job"
      say: "Even at companies that are very good at this, a lot of tests don't win. They don't hide those. They write them down, because next year somebody will have the same idea."
    - show: "Be the calm one"
      say: "So when everyone's excited about day two, be the calm one. Let it finish. The truth doesn't mind waiting until Friday."
---
## Why

Many ideas don't do what their authors expect, and smart people can't tell in advance which ones will. Careful experiments let a team be wrong cheaply. Careless ones make it wrong with confidence.

```guess
q: "A test was planned as 50/50, and ends with 52,000 against 48,000 people. What do you do?"
options:
  - "Look at the winner"
  - "Find out first why the split is off"
  - "Ignore it, that's close enough"
answer: 1
why: "With 100,000 people, chance almost never produces such a gap. Something is losing people in one group, so the comparison isn't fair."
```

## What

**A hypothesis with a plan**

> **Because** 34% of people leave on the page where the delivery fee first appears,
> **we believe** showing the fee on the product page
> **will raise** completed orders per visitor by at least 2%.
> **Guardrails:** average order value, support contacts.
> **Size and length:** calculated for a 2% change, whole weeks only. **If flat:** keep the current page.

## How

**Reading the result, in this order**

1. **Set-up:** does the split match the plan? A **sample ratio mismatch** means that people went missing from one group. Stop and find out why.
2. **Main metric:** the effect and its range.
3. **Guardrails:** did anything get worse beyond its limit?
4. **Segments:** only the ones you named in advance count. The rest are ideas.
5. **Decision:** the one you wrote down.

| Result | Meaning |
|---|---|
| +2% (0.5 to 3.5) | Launch |
| +0.2% (-0.3 to 0.7) | Any effect is small; choose the simpler version |
| +3% (-4 to 10) | You learned very little; you needed more people |

**When you can't randomise people**

- **Randomise something else:** cities, shops, or days (a **switchback** test for things like delivery pricing).
- **Difference in differences:** compare the change in the treated group with the change in a similar one. Pune +12, Nashik +5, so about +7. It assumes both would have moved in parallel. Show the past data that supports this.
- **Interrupted time series:** project the old trend forward and compare. Weak if anything else changed at the same time.

## Gotcha

In marketplaces and social products, the groups affect each other. If half the riders get better offers, they take orders from the other half, and the test can show a gap much bigger than the real effect. Split by city or by time instead.
