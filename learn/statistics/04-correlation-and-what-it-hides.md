---
title: "Correlation, and what it hides"
module: 3
minutes: 9
keyidea:
  - "**Correlation** says two things move together in a straight-line way, from -1 to 1. It does not say why."
  - "Two things can move together because A causes B, B causes A, something else causes both, or by chance."
  - "**Simpson's paradox:** a trend can reverse when you split the data, because the groups have different mixes."
code:
  - title: "see the paradox"
    prompt: |
      Each row is `(partner, area, on_time, total)`. Write `rate(rows, partner, area=None)`: the share that's on time for a partner, in one area or overall.
    starter: |
      rows = [("old", "city", 850, 1000), ("old", "village", 100, 200),
              ("new", "city", 180, 200),  ("new", "village", 600, 1000)]

      def rate(rows, partner, area=None):
          return 0

      for area in ("city", "village", None):
          print(area or "overall", rate(rows, "old", area), rate(rows, "new", area))
    solution: |
      rows = [("old", "city", 850, 1000), ("old", "village", 100, 200),
              ("new", "city", 180, 200),  ("new", "village", 600, 1000)]

      def rate(rows, partner, area=None):
          picked = [r for r in rows if r[0] == partner and (area is None or r[1] == area)]
          return sum(r[2] for r in picked) / sum(r[3] for r in picked)

      for area in ("city", "village", None):
          print(area or "overall", rate(rows, "old", area), rate(rows, "new", area))
    tests: |
      assert rate(rows, "new", "city") == 0.9, "New partner, city: 180 of 200 = 0.9."
      assert rate(rows, "old", "village") == 0.5, "Old partner, village: 100 of 200 = 0.5."
      assert abs(rate(rows, "new") - 0.65) < 1e-9, "New partner overall: 780 of 1,200 = 0.65. Add up first, then divide. Don't average the two rates."
      assert abs(rate(rows, "old") - 950/1200) < 1e-9, "Old partner overall: 950 of 1,200."
    hints:
      - "First collect the matching rows. `area is None` means every area."
      - "Add up `on_time` and `total` separately, and divide at the end."
reasoning:
  - kind: bug
    prompt: "\"Users who turn on notifications are 3 times more likely to still be here after a month. Let's turn them on for everyone.\" What is the strongest objection?"
    choices:
      - text: "The sample is probably too small."
        why: "It may be large. More data would show the same gap and the same problem."
      - text: "Keen users choose to turn them on. The gap may show who they are, not what notifications do."
        correct: true
        why: "Keenness is a confounder. Test it: prompt a random half of new users, and compare the two halves."
      - text: "Notifications can't affect retention."
        why: "They might. The data just can't tell you yet."
    takeaway: "When people choose for themselves, you are comparing different people, not different treatments."
video:
  why:
    - show: "Ice cream and drowning"
      say: "On days when more ice cream is sold, more people drown. That's true. You can check it. So, should we ban ice cream? You're smiling, because you can already see what's going on."
    - show: "It's just hot outside"
      say: "It's summer. When it's hot, people buy ice cream, and they also go swimming. The heat's behind both. But when it's your company's data, and the chart looks good, that hidden summer's much harder to spot."
  how:
    - show: "What the number tells you"
      say: "Correlation is a number between minus one and one. Near one, they rise together. Near minus one, one goes up as the other goes down. Near zero, there's no straight line pattern. There might still be a curve, though. So always draw it."
      points: ["+1: rise together", "-1: opposite ways", "0: no straight line", "Always draw the dots"]
    - show: "Four stories for every chart"
      say: "So every time you see two lines move together, tell yourself four stories. This causes that. That causes this. Something else causes both. Or, it's a coincidence. Only when you've tried to kill the other three, can you believe the first."
      points: ["A causes B", "B causes A", "C causes both", "Coincidence"]
    - show: "People who use it, stay"
      say: "Here's the one you'll meet at work. Customers who use our search feature stay longer. So let's push everyone to use search! But maybe keen customers use everything, search included. You'd be giving running shoes to people, and expecting them to become athletes."
    - show: "When the total lies"
      say: "Now for a really strange one. A new delivery partner is quicker in the city, and also quicker in the villages. But overall, they're slower. How's that possible? Because they do most of the village deliveries, and those are always slow. Split it up, and the picture flips."
      points: ["City: new partner faster", "Village: new partner faster", "Overall: new partner slower", "They do more villages"]
  recap:
    - show: "Look for the summer"
      say: "So when somebody shows you a lovely relationship, ask, what's the summer here? What else could be moving both of these?"
    - show: "If you want to know, try it"
      say: "And if you really have to know whether one thing causes another, there's an honest way to find out. Change it for some people and not for others, chosen by a coin. That's an experiment, and it's up next."
---
## Why

Companies act on relationships: "users who do X stay longer, so make everyone do X". If X is only a sign of keen users, the project fails and nobody understands why.

```guess
q: "A new partner is faster in the city **and** in villages, but slower overall. Is that possible?"
options:
  - "No, that's a mistake"
  - "Yes, if it does most of the slow village deliveries"
answer: 1
why: "That's Simpson's paradox. The mix decides the total. Compare within each area."
```

## What

The **correlation coefficient** `r` runs from -1 to 1 and measures how closely points follow a straight line.

- `r` near 0 can still hide a strong curve. Plot the points.
- `r` says nothing about the size of the effect, only how tidy the line is.
- One extreme point can create or destroy a correlation.

Four explanations for any correlation:

1. A causes B.
2. B causes A (reverse causation).
3. C causes both (a **confounder**).
4. Chance.

## How

**Simpson's paradox**, with share of deliveries on time:

| | Old partner | New partner |
|---|---|---|
| City | 850 of 1,000 (85%) | 180 of 200 (90%) |
| Village | 100 of 200 (50%) | 600 of 1,000 (60%) |
| **Overall** | **950 of 1,200 (79%)** | **780 of 1,200 (65%)** |

The new partner wins in both areas and loses overall, because most of its work is in villages. The mix, not the performance, drives the total.

Which one should you believe? If area affects both who gets the job and how long it takes, compare **within** area.

When you find a correlation:

1. Write down what else could cause both.
2. Split by it and see whether the relationship survives.
3. Check the order in time: did A really come first?
4. If the decision is expensive, run an experiment.

## Gotcha

Splitting is not always right. If a feature makes people order more, and ordering more makes them stay, splitting by "number of orders" removes the very effect you are looking for. Split by things that came **before** the cause, not by its results.
