---
title: "Spread: how far from typical?"
module: 0
minutes: 11
keyidea:
  - "An average without its **spread** is half a statement."
  - "**Standard deviation** is the typical distance from the mean. **Percentiles** say how many stay below a value."
  - "For people waiting, look at p95: it describes the ones who complain."
code:
  - title: "two buses"
    prompt: |
      Write `spread(xs)`, which returns a dict with

      - `sd`: the standard deviation of a **sample** (divide by `n − 1`), rounded to 2 places. `None` if there are fewer than 2 values.
      - `within`: the share of the values that are at most one standard deviation from the mean, rounded to 2 places. `None` as well with fewer than 2 values.

      Calculate it yourself, without the `statistics` module.
    starter: |
      def spread(xs):
          return {"sd": 0, "within": 0}

      print("bus A:", spread([28, 30, 32, 30]))
      print("bus B:", spread([15, 30, 45, 30]))
    solution: |
      def spread(xs):
          n = len(xs)
          if n < 2:
              return {"sd": None, "within": None}
          mean = sum(xs) / n
          sd = (sum((x - mean) ** 2 for x in xs) / (n - 1)) ** 0.5
          within = sum(abs(x - mean) <= sd for x in xs) / n
          return {"sd": round(sd, 2), "within": round(within, 2)}

      print("bus A:", spread([28, 30, 32, 30]))
      print("bus B:", spread([15, 30, 45, 30]))
    tests: |
      assert spread([2, 4, 6])["sd"] == 2, "For 2, 4, 6 the sample standard deviation is 2. If you get 1.63, you divided by n instead of n - 1."
      assert spread([28, 30, 32, 30])["sd"] == 1.63, "Bus A should have a standard deviation of 1.63 minutes."
      assert spread([15, 30, 45, 30])["sd"] == 12.25, "Bus B should have 12.25 minutes."
      assert spread([28, 30, 32, 30])["within"] == 0.5, "For bus A, 2 of 4 trips are within one standard deviation: 0.5."
      assert spread([5, 5, 5]) == {"sd": 0, "within": 1}, "If all values are equal, the spread is 0 and all of them are within it."
      assert spread([5]) == {"sd": None, "within": None}, "One value has no spread. Return None for both."
    hints:
      - "`sum((x - mean) ** 2 for x in xs)` adds up the squared distances."
      - "The root is `** 0.5`."
      - "Compare the distances with the unrounded standard deviation."
reasoning:
  - kind: better
    prompt: "Which sentence helps a customer plan?"
    choices:
      - text: "\"Our average delivery time is 30 minutes.\""
        why: "Half of them may wait much longer, and nobody knows how much."
      - text: "\"Usually 25 to 35 minutes. 95 of 100 orders arrive within 45.\""
        correct: true
        why: "It gives the normal case and an honest worst case."
      - text: "\"The variance is 64.\""
        why: "In square minutes. Nobody can imagine that."
    takeaway: "Say what's typical, and how far from it things usually are."
video:
  why:
    - show: "Two buses"
      say: "Two buses go to your office. Both take thirty minutes on average. The first one's always between twenty eight and thirty two. The other's sometimes fifteen, and sometimes an hour. You've got an interview at nine. Which one do you take? Exactly. And the average said that they're the same."
  how:
    - show: "How far away, usually?"
      say: "So we need a second number. How far from the average is it, usually? You take each value, and measure the distance to the middle. Then you average the distances. That's nearly it."
      points: ["Bus A: 28, 30, 32", "Bus B: 15, 30, 45", "Same average, different life"]
    - show: "Why the squares?"
      say: "Nearly, because some are above and some are below, and then they cancel out. So we square them first. A minus becomes a plus. Average those, and take the root at the end, to get back to minutes. That's the standard deviation. It sounds much worse than it is."
      points: ["Distance from the mean", "Square it", "Average", "Take the root"]
    - show: "Line them up"
      say: "There's another way, and I like it even better. Line everybody up, from the shortest wait to the longest. Then walk along to the ninety fifth person out of a hundred, and ask, how long did you wait? Forty minutes? Good. Now you can say, ninety five out of a hundred wait less than forty minutes. Your grandmother understands that sentence."
    - show: "Which one when?"
      say: "If the values sit nicely around the middle, take the standard deviation. If there's a long tail, like with money and with waiting, take percentiles. One billionaire ruins the standard deviation, as well."
  recap:
    - show: "Always two numbers"
      say: "So from today on, never give just one number. Thirty minutes, and usually between twenty eight and thirty two. That's a sentence that people can plan with."
---
## Why

Averages hide the experience of individual people. A delivery service with an average of 30 minutes can be wonderful or infuriating. The difference is the spread.

```guess
q: "Every order in a city takes 5 minutes longer than before. What happens to the standard deviation?"
options:
  - "It grows by 5"
  - "Nothing"
  - "It doubles"
answer: 1
why: "Everyone moved by the same amount, so the distances from the mean stay the same. The mean grows by 5, the spread doesn't change."
```

## What

| Measure | Says | Weakness |
|---|---|---|
| Range | Largest minus smallest | Two odd values decide it |
| Standard deviation | Typical distance from the mean | Outliers inflate it |
| Interquartile range (IQR) | Width of the middle half: p75 − p25 | Says nothing about the edges |
| p90, p95, p99 | "95% are below this" | Needs a lot of data at the edge |

By hand, for 2, 4, 6:

```
mean            4
distances      -2   0   2
squared         4   0   4      sum 8
variance        8 / 3 = 2.67   (all values)   or  8 / 2 = 4  (a sample)
std deviation   1.63                          or  2
```

## How

**n or n − 1?** If your data is only a sample, divide by `n − 1`. The mean was calculated from the same values, so they sit a little too close to it, and the correction makes up for that. With 1,000 values you won't see a difference.

**Careful, different defaults:** `numpy.std` divides by `n`. pandas `.std()`, SQL `stddev` and Excel `STDEV.S` divide by `n − 1`.

**A useful rule of thumb** for bell-shaped data: about 68% lie within 1 standard deviation of the mean, about 95% within 2. For lopsided data, that isn't true.

## Gotcha

"Average 24 minutes, standard deviation 30" is a warning sign. Waiting times can't be negative, so there must be a long tail. Switch to the median and percentiles.
