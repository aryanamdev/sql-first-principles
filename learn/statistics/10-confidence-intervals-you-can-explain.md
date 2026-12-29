---
title: "Confidence intervals you can explain"
module: 1
minutes: 10
keyidea:
  - "Report a **range**, not a point: \"between 36% and 56%\"."
  - "The 95% describe the **method**: in the long run, 95 of 100 such intervals contain the true value."
  - "Ask at both ends: **would I decide the same?**"
code:
  - title: "throw a hundred nets"
    prompt: |
      Check for yourself that 95% means what it says. `interval(sample)` should return the lower and upper end of a 95% interval for a proportion (`sample` is a list of 0 and 1): estimate ± 1.96 × `sqrt(p × (1 − p) / n)`.

      Then write `coverage(truth, n, runs=1000)`: draw samples of size `n` from a world in which the true share is `truth`, and return the share of the intervals that contain `truth`.
    starter: |
      import random
      random.seed(5)

      def interval(sample):
          p = sum(sample) / len(sample)
          return p, p

      def coverage(truth, n, runs=1000):
          return 0

      print("fair case, n = 200:  ", coverage(0.40, 200))
      print("rare event, n = 20:  ", coverage(0.03, 20))
    solution: |
      import random
      random.seed(5)

      def interval(sample):
          n = len(sample)
          p = sum(sample) / n
          margin = 1.96 * (p * (1 - p) / n) ** 0.5
          return p - margin, p + margin

      def coverage(truth, n, runs=1000):
          hits = 0
          for _ in range(runs):
              sample = [int(random.random() < truth) for _ in range(n)]
              low, high = interval(sample)
              hits += low <= truth <= high
          return hits / runs

      print("fair case, n = 200:  ", coverage(0.40, 200))
      print("rare event, n = 20:  ", coverage(0.03, 20))
    tests: |
      low, high = interval([1] * 46 + [0] * 54)
      assert abs(low - 0.3623) < 0.001 and abs(high - 0.5577) < 0.001, "46 of 100 should give about 0.362 to 0.558."
      c = coverage(0.40, 200)
      assert 0.91 < c < 0.98, f"About 95% of the intervals should contain the truth, but you got {c:.0%}."
      c = coverage(0.03, 20)
      assert 0.3 < c < 0.65, "For rare events and small samples, the simple formula fails badly: it should catch the truth only about half the time."
    hints:
      - "In each run: draw `n` values with `random.random() < truth`, call `interval`, and check `low <= truth <= high`."
      - "Look at the second line. If there's no hit among 20, the interval is 0 to 0, and that's certainly too narrow."
reasoning:
  - kind: better
    prompt: "Which sentence is right for the interval 36% to 56%?"
    choices:
      - text: "\"The true value is exactly in the middle, 46%.\""
        why: "The middle is the best estimate, but not certain."
      - text: "\"Our best estimate is 46%. Values from 36% to 56% fit our data well.\""
        correct: true
        why: "It names the estimate and the uncertainty, and doesn't promise too much."
      - text: "\"95% of our customers are between 36% and 56%.\""
        why: "The interval is about the share, not about single customers."
    takeaway: "Give a range, and check whether both ends lead to the same decision."
video:
  why:
    - show: "The weather app"
      say: "It says, twenty six degrees tomorrow. Do you believe that it'll be exactly twenty six? Of course not. If it said, between twenty four and twenty eight, you'd trust it more, although it sounds less certain. It's been honest with you."
  how:
    - show: "A net, not a spear"
      say: "Imagine you're catching a fish in muddy water. With a spear, you nearly always miss. With a net, you've got a good chance. A single number is a spear. An interval's a net. And you decide how big your net is."
      points: ["One number: a spear", "An interval: a net", "Bigger net: surer, but vaguer"]
    - show: "What are the 95 percent?"
      say: "Now the bit where nearly everyone slips. Ninety five percent doesn't mean, the fish is in this net with ninety five percent chance. It means, I've got a way of throwing nets that catches the fish ninety five times out of a hundred. This one here? Either it's in there or it isn't. For everyday use, the difference is small. But in an interview, they'll ask."
    - show: "What's it good for?"
      say: "And here's what I use it for. Not for reporting. For deciding. Say the new page brings between plus one and plus five percent. Then I'd build it at one percent, and at five. Good, decided. If it's between minus three and plus five, then I'd do something different at each end. So I need more data."
      points: ["Same decision at both ends: go", "Different: more data", "Range too wide to help: say so"]
  recap:
    - show: "Say it in one sentence"
      say: "So practise this sentence. About forty six percent, probably between thirty six and fifty six. It's short, it's honest, and nobody can catch you out."
---
## Why

A single number sounds more certain than it is. Two weeks later it's 3 points lower, and everybody looks for a reason that doesn't exist. A range prevents that.

```guess
q: "A poll says 46% ± 3 points, last month it was 44% ± 3. What do you know?"
options:
  - "Support has risen by 2 points"
  - "It could have risen, stayed the same or even fallen a little"
  - "Support has fallen"
answer: 1
why: "The ranges overlap widely: 43 to 49 and 41 to 47. A difference of 2 points is well within the usual wobble."
```

## What

**95% interval** ≈ estimate ± 1.96 standard errors. Other levels:

| Level | ± standard errors | What you pay |
|---|---|---|
| 80% | 1.28 | Narrow, wrong 1 time in 5 |
| 95% | 1.96 | The usual compromise |
| 99% | 2.58 | Wide, wrong 1 time in 100 |

With the bootstrap you don't need a formula: sort the results of all runs and cut off 2.5% at each end.

## How

| Interval for the improvement | Meaning |
|---|---|
| +1 to +5 points | It helps. Is even +1 worth the cost? |
| −0.1 to +0.2 points | There's practically no effect |
| −3 to +5 points | You don't know yet |

The third isn't "no effect". It's "too little data". That's the most frequent mistake when reading results.

**In a chart:** draw the interval as a thin line on each bar, and say in the caption what it shows.

## Gotcha

If two 95% intervals overlap, that doesn't prove there's no difference. Calculate the interval **for the difference** itself, and check whether it contains 0. That's the right comparison.
