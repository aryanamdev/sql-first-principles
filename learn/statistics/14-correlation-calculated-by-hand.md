---
title: "Correlation, calculated by hand"
module: 3
minutes: 10
keyidea:
  - "Correlation `r` says how closely two things follow a **straight line**, from −1 to 1."
  - "It doesn't say how **steep** the line is, and it's blind to curves."
  - "Always draw the points. Very different pictures can have exactly the same `r`."
code:
  - title: "calculate it, then fool it"
    prompt: |
      Write `corr(xs, ys)` with the formula above. If all the values on one side are the same, `r` isn't defined: return `None`. Then fill `fooled` with at least 5 points `(x, y)` that have a clear connection, but where `r` is almost 0 (between −0.05 and 0.05). Each `y` must depend only on `x`: the same `x` twice isn't allowed.
    starter: |
      def corr(xs, ys):
          return 0

      fooled = [(1, 1), (2, 2), (3, 3), (4, 4), (5, 5)]

      print("height and weight:", corr([150, 160, 170, 180, 190], [52, 61, 66, 80, 84]))
      print("fooled:", corr(*zip(*fooled)))
    solution: |
      def corr(xs, ys):
          n = len(xs)
          mx, my = sum(xs) / n, sum(ys) / n
          together = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
          sx = sum((x - mx) ** 2 for x in xs)
          sy = sum((y - my) ** 2 for y in ys)
          if sx == 0 or sy == 0:
              return None
          return together / (sx * sy) ** 0.5

      fooled = [(-2, 4), (-1, 1), (0, 0), (1, 1), (2, 4)]      # y = x², a perfect curve

      print("height and weight:", corr([150, 160, 170, 180, 190], [52, 61, 66, 80, 84]))
      print("fooled:", corr(*zip(*fooled)))
    tests: |
      assert abs(corr([1, 2, 3], [10, 20, 30]) - 1) < 1e-9, "A perfectly rising line has r = 1."
      assert abs(corr([1, 2, 3], [3, 2, 1]) + 1) < 1e-9, "A perfectly falling line has r = -1."
      assert abs(corr([150, 160, 170, 180, 190], [52, 61, 66, 80, 84]) - 0.9873) < 0.001, "Height and weight should give about 0.987."
      assert abs(corr([1, 2, 3, 4], [100, 200, 300, 500]) - corr([1000, 2000, 3000, 4000], [1, 2, 3, 5])) < 1e-9, "The unit mustn't matter."
      assert corr([1, 2, 3], [5, 5, 5]) is None, "If all y are equal, return None instead of dividing by 0."
      xs, ys = [p[0] for p in fooled], [p[1] for p in fooled]
      assert len(fooled) >= 5 and len(set(xs)) == len(xs), "fooled needs at least 5 points, each with its own x."
      r = corr(xs, ys)
      assert r is not None and abs(r) <= 0.05, "For fooled, r should be almost 0. Which shape goes down and then up again?"
    hints:
      - "Calculate the two means first, then the three sums."
      - "A shape that falls and then rises in the same way has no straight-line trend at all. Try `y = x * x` with x from −2 to 2."
reasoning:
  - kind: data
    prompt: "\"The more stores in a city, the more complaints: r = 0.9. More stores make people unhappy.\" What do you say?"
    choices:
      - text: "That's clear with 0.9."
        why: "A tidy line isn't an explanation."
      - text: "Large cities have more of everything. Compare complaints **per customer**."
        correct: true
        why: "City size drives both. Once you divide by it, the connection may vanish or turn around."
      - text: "The number must be wrong."
        why: "It's probably right. The conclusion isn't."
    takeaway: "r measures how straight, not how steep and not why."
video:
  why:
    - show: "Tall and heavy"
      say: "Tall people are usually heavier. Not always. You know a thin beanpole, and somebody short and solid. But if I tell you that someone's two metres tall, then your guess for the weight goes up. That's correlation. Knowing the one helps you to guess the other."
  how:
    - show: "Together or not"
      say: "And how do you measure it? For each person, ask two things. Taller than average? Heavier than average? If it's both yes, or both no, that's a point for, together. If it's one of each, a point against. Add it all up. That's the idea, really."
      points: ["Both above: plus", "Both below: plus", "One of each: minus", "Add them up, then scale to −1 … 1"]
    - show: "Tidy, not steep"
      say: "Now careful. If it says nought point nine, that means that the points sit neatly on a line. It doesn't mean that the line's steep. Perhaps each extra advert brings exactly one rupee. Very neat, very reliable, and completely useless."
    - show: "Blind to curves"
      say: "And it's blind to curves. Too little sleep, you're bad at your job. Too much, also bad. In the middle, good. That's a very strong connection! And the number says, zero. Because it only looks for straight lines."
    - show: "Draw it"
      say: "There are four famous sets of data. They all have the same average, the same spread, and the same correlation. And when you draw them, one's a cloud, one's a curve, and in one there's a single rebel who does everything on his own. So please, draw it."
  recap:
    - show: "In the exercise"
      say: "You'll calculate it yourself, and then you'll try to fool it. That's the best way to stop trusting it too much."
---
## Why

"Do these two go together?" is one of the most common questions in analysis. Correlation gives a quick first answer, and it's very often misread.

```guess
q: "Advertising and sales have `r = 0.95`. Does that mean that advertising is worth it?"
options:
  - "Yes, 0.95 is nearly perfect"
  - "You can't tell: `r` doesn't say how many rupees one rupee of advertising brings"
  - "No"
answer: 1
why: "`r` measures how tidy the line is. The slope tells you what an extra rupee brings. And neither tells you what causes what."
```

## What

```
r = sum of (x − mean x)(y − mean y)
    ─────────────────────────────────────────────
    √ sum of (x − mean x)²  ×  √ sum of (y − mean y)²
```

- `r = 1`: all points on a rising line. `r = −1`: on a falling one. `r = 0`: no **straight-line** connection.
- The unit doesn't matter: metres or feet, same `r`.
- **Slope** of the best line: `sum of (x − mean x)(y − mean y) / sum of (x − mean x)²`. It answers "how much more y for one more x".
- **Spearman** uses ranks instead of values. It copes with outliers and with curves that only ever rise.

## How

1. **Draw** a scatter plot. With thousands of points, use transparency.
2. Calculate `r`, and the slope with its unit: "₹3.20 more sales per rupee".
3. Take away the most extreme point and calculate again. If `r` drops from 0.8 to 0.1, one point made the whole story.
4. Look at the groups separately. A relationship can appear only because of mixing.

How large is large? In physics 0.9 is poor, for human behaviour 0.3 is remarkable. Compare with similar questions.

## Gotcha

Two things that both grow over time always correlate: your revenue and the number of your grey hairs. Compare the **changes** from month to month, not the levels.
