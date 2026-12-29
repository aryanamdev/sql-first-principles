---
title: "Standard error from first principles"
module: 1
minutes: 11
keyidea:
  - "The **standard error** is the spread you'd get if you repeated the whole study many times."
  - "It shrinks with the **square root** of the sample: four times the data, half the error."
  - "The **bootstrap** estimates it by resampling your own data. No formula needed."
code:
  - title: "the hat"
    prompt: |
      Write `bootstrap_se(xs, stat, runs=1000)`. For each run, draw `len(xs)` values **with replacement** (`random.choices`), and calculate `stat` for them. Return the standard deviation of all the results (`statistics.stdev`).
    starter: |
      import random, statistics
      random.seed(1)

      def bootstrap_se(xs, stat, runs=1000):
          return 0

      times = [random.gauss(26, 8) for _ in range(100)]
      print("bootstrap:", round(bootstrap_se(times, statistics.mean), 2))
      print("formula:  ", round(statistics.stdev(times) / len(times) ** 0.5, 2))
      print("median:   ", round(bootstrap_se(times, statistics.median), 2), "(there's no simple formula for this one)")
    solution: |
      import random, statistics
      random.seed(1)

      def bootstrap_se(xs, stat, runs=1000):
          results = [stat(random.choices(xs, k=len(xs))) for _ in range(runs)]
          return statistics.stdev(results)

      times = [random.gauss(26, 8) for _ in range(100)]
      print("bootstrap:", round(bootstrap_se(times, statistics.mean), 2))
      print("formula:  ", round(statistics.stdev(times) / len(times) ** 0.5, 2))
      print("median:   ", round(bootstrap_se(times, statistics.median), 2), "(there's no simple formula for this one)")
    tests: |
      formula = statistics.stdev(times) / 10
      r = bootstrap_se(times, statistics.mean)
      assert r > 0, "The result is 0. If you draw without replacement, you get the same values each time. Use random.choices."
      assert 0.85 * formula < r < 1.15 * formula, f"It should be close to the formula ({formula:.2f}), but it was {r:.2f}. Draw exactly len(xs) values each time."
      assert bootstrap_se([5, 5, 5, 5], statistics.mean) == 0, "If all values are equal, there's no uncertainty: 0."
      calls = []
      bootstrap_se([1, 2, 3], lambda s: calls.append(len(s)) or sum(s), runs=50)
      assert len(calls) == 50 and set(calls) == {3}, "Call stat once for each run, with as many values as the original sample has."
    hints:
      - "`random.choices(xs, k=len(xs))` draws with replacement."
      - "Collect all the results in a list, then `statistics.stdev(results)`."
reasoning:
  - kind: concept
    prompt: "\"The standard deviation is 10 minutes, so our average is only certain to within 10 minutes.\" With 400 deliveries, what's right?"
    choices:
      - text: "That's right."
        why: "It mixes up the spread of single deliveries with that of the average."
      - text: "The average is certain to about 1 minute: the standard error is 10 ÷ √400 = 0.5, and twice that covers about 95%."
        correct: true
        why: "Single deliveries vary by 10 minutes. The average of 400 varies far less."
      - text: "You can't tell."
        why: "You can. You have the standard deviation and the number."
    takeaway: "The data varies by its standard deviation, your average by its standard error."
video:
  why:
    - show: "What if you did it again?"
      say: "You've measured forty deliveries. Average, twenty six minutes. Now imagine a parallel world. In that one, you measured forty other deliveries. What would you have got? Twenty five? Twenty eight? Perhaps thirty five? That's the question. How much does my result depend on luck?"
  how:
    - show: "Many worlds"
      say: "If you could visit a thousand of those worlds, you'd have a thousand averages. Draw them, and you get a neat little hill. How wide that hill is, that's the standard error. It isn't how different the deliveries are. It's how different the averages are."
    - show: "Two spreads"
      say: "People mix those two up all the time. The deliveries vary a lot, between ten and sixty minutes. The averages of forty deliveries vary very little. Because in each group of forty, there are fast ones and slow ones, and they balance each other."
      points: ["Standard deviation: single deliveries", "Standard error: averages of a group"]
    - show: "Four times the work"
      say: "And the more you put into a group, the better they balance. But slowly. For half the uncertainty, you need four times as many. It's a bit annoying. That's why the last bit of precision's always so expensive."
    - show: "Only one world?"
      say: "But we've only got one world. So here's a lovely trick. Put your forty deliveries into a hat. Draw one, write it down, put it back. Do that forty times. That's a new, invented sample. Take its average. And do the whole thing a thousand times. It feels like cheating. It works surprisingly well."
      points: ["Draw, note, put back", "40 times: one new sample", "1,000 samples: a hill", "Its width: the standard error"]
  recap:
    - show: "It works for nearly anything"
      say: "And you can do that with a median, with a ratio, with nearly anything, even if there's no formula in the book. In the exercise, you'll build the hat."
---
## Why

Every measured number has a cousin that you'd have got with slightly different luck. The standard error tells you how far apart those cousins live.

```guess
q: "You measure 10,000 deliveries instead of 100. What gets much smaller?"
options:
  - "The standard deviation of the deliveries"
  - "The standard error of the average"
  - "Both"
answer: 1
why: "The city's traffic doesn't become more regular because you look more often. But your knowledge of the average becomes 10 times more precise."
```

## What

```
standard error of a mean = standard deviation / √n
```

| Deliveries `n` | SD | Standard error |
|---|---|---|
| 25 | 10 min | 2.0 min |
| 100 | 10 min | 1.0 min |
| 400 | 10 min | 0.5 min |

**Why the root?** When you add `n` independent values, their variances add up, so the variance of the sum is `n × SD²`, and its spread is `√n × SD`. For the mean you divide by `n`, which leaves `SD / √n`.

**Why a bell?** Averages of many independent values form a bell shape even if the single values don't (central limit theorem). With a very long tail, it takes a lot more of them.

## How

**Bootstrap:**

1. Draw `n` values from your `n` values, **with replacement**.
2. Calculate your number: mean, median, ratio, whatever you need.
3. Repeat 1,000 to 10,000 times.
4. The standard deviation of the results is the standard error.

Draw the independent units: if one customer has 30 orders, draw **customers**, and take all of their orders with them.

## Gotcha

The bootstrap measures chance, not bias. If your forty deliveries are all from Tuesday, then all the invented samples are from Tuesday as well.
