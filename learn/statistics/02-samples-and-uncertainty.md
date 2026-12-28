---
title: "Samples and uncertainty"
module: 1
minutes: 10
keyidea:
  - "A **sample** gives a slightly different answer each time. That wobble is normal, not a mistake."
  - "The **standard error** is the typical size of the wobble. It shrinks with the square root of the sample size: four times the data, half the error."
  - "A **95% confidence interval** comes from a method that captures the truth about 95 times in 100. It does not fix a biased sample."
code:
  - title: "how sure are we?"
    prompt: |
      Write `interval(yes, n)`. It returns the lower and upper end of the 95% interval for a proportion as a tuple, rounded to 3 decimals: estimate ± 1.96 × standard error.
    starter: |
      import math

      def interval(yes, n):
          p = yes / n
          return p, p

      print(interval(46, 100))
      print(interval(4600, 10000))
    solution: |
      import math

      def interval(yes, n):
          p = yes / n
          margin = 1.96 * math.sqrt(p * (1 - p) / n)
          return round(p - margin, 3), round(p + margin, 3)

      print(interval(46, 100))
      print(interval(4600, 10000))
    tests: |
      assert interval(46, 100) == (0.362, 0.558), "46 of 100 should give about 36.2% to 55.8%."
      assert interval(4600, 10000) == (0.45, 0.47), "With 10,000 people it's much narrower: 45% to 47%."
      assert interval(50, 100)[1] - interval(50, 100)[0] > 1.9 * (interval(200, 400)[1] - interval(200, 400)[0]), "Four times the people should halve the width."
    hints:
      - "The standard error is `math.sqrt(p * (1 - p) / n)`."
      - "The margin is 1.96 times that. Subtract it and add it."
reasoning:
  - kind: concept
    prompt: "A restaurant with 8 reviews has 4.9 stars. Another with 2,000 reviews has 4.6. Which can you say is better?"
    choices:
      - text: "The first, because 4.9 is higher than 4.6."
        why: "With 8 reviews the wobble is large. Two unhappy customers would change the picture."
      - text: "You can't tell yet. The second is known precisely; the first could easily be anywhere from very good to ordinary."
        correct: true
        why: "Small samples produce the highest and the lowest scores simply by luck. That is why the top of any ranking is full of small groups."
      - text: "The second, because more reviews means better food."
        why: "More reviews means more certainty, not more quality."
    takeaway: "Before comparing two numbers, ask how much each would wobble if you collected it again."
video:
  why:
    - show: "One spoon of dal"
      say: "How do you know if a huge pot of dal has enough salt? You don't drink the pot. You stir it well, and taste one spoon. That's sampling. And the most important word in that sentence wasn't spoon. It was stir."
    - show: "Taste it again"
      say: "Now taste another spoon. Slightly different. Did the dal change? No. Each spoon just catches a little more of this, and a little less of that. Every sample does that. So the question is, how much do spoons differ from each other?"
  how:
    - show: "Ask a hundred people, then another hundred"
      say: "Say that in a city, exactly half the people like your app. You ask a hundred of them. You might hear forty six. Ask another hundred, and you hear fifty three. Nobody lied. That's just luck, in the way people were picked."
      points: ["The truth: 50 in 100", "First survey: 46", "Second survey: 53", "Nobody was wrong"]
    - show: "How big is the wobble?"
      say: "That usual amount of wobble has a name. The standard error. For a yes or no question with a hundred people, it's about five points. So forty six and fifty three are perfectly ordinary."
      points: ["100 people: about 5 points", "400 people: about 2.5", "10,000 people: about half a point"]
    - show: "Four times the work, half the wobble"
      say: "And notice how slowly it improves. To halve the wobble, you need four times as many people. That's why surveys often stop at one or two thousand. After that, you're paying a lot for a tiny bit more certainty."
    - show: "Give a range, not a point"
      say: "So instead of saying, forty six percent like it, say, somewhere between thirty six and fifty six. That's a confidence interval. Roughly two wobbles either side. It sounds less sure. It's actually more honest, and more useful."
      points: ["Best guess: 46%", "Two standard errors either side", "Range: about 36% to 56%"]
  recap:
    - show: "Did you stir the pot?"
      say: "But all of that assumes that you stirred. If you only ask people inside a gym how often they exercise, ten thousand answers won't help. You'll be very precise, and very wrong."
    - show: "What's the plus or minus?"
      say: "So when somebody gives you a number from a sample, ask two things. Who did you ask? And, plus or minus what?"
---
## Why

You almost never see everyone. You see this week's users, or 400 people who answered. The number you get would have been a bit different with another 400. If you don't know how different, you will react to luck.

```guess
q: "You survey 100 people. How many do you need for **half** the uncertainty?"
options:
  - "200"
  - "400"
  - "1,000"
answer: 1
why: "The uncertainty shrinks with the square root of the sample. Half the error needs four times the people."
```

## What

- **Population:** everyone you care about.
- **Sample:** the ones you measured.
- **Sampling error:** the difference that comes from who happened to be picked.
- **Bias:** a difference that comes from **how** you picked. More data does not remove it.

The **standard error (SE)** is the typical sampling error. For a proportion `p` from `n` people:

```
SE = sqrt( p × (1 - p) / n )

p = 0.5, n = 100    → 0.05    (5 points)
p = 0.5, n = 400    → 0.025   (2.5 points)
p = 0.5, n = 10,000 → 0.005   (half a point)
```

For an average, `SE = standard deviation / sqrt(n)`.

Why the square root? Lucky highs and lows partly cancel as you add people. The total error grows, but more slowly than `n`, so the average error shrinks like `1 / sqrt(n)`.

## How

A **95% confidence interval** is roughly the estimate plus or minus 2 standard errors:

```
46% ± 2 × 5%  →  about 36% to 56%
```

How to read it: if you repeated the survey many times and built an interval each time, about 95 in 100 of those intervals would contain the true value.

How to use it:

1. Compute the estimate and its SE.
2. Report the range.
3. Ask whether the decision is the same at both ends. If yes, stop collecting. If no, get more data.

## Gotcha

This simple formula struggles when the sample is tiny or the proportion is near 0% or 100%. Zero complaints from 20 customers does not mean a 0% complaint rate. A handy rule: with 0 events in `n` tries, the true rate could still be as high as about `3 / n`, here 15%.
