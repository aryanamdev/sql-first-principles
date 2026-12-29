---
title: "When you look at too many things"
module: 2
minutes: 10
keyidea:
  - "Each test of nothing has a 5% chance of a **false alarm**. With 20 tests, one is almost expected."
  - "**Choose one** main question beforehand. All the others are ideas for the next test."
  - "If you must look at many, correct for it: **Holm** or **Benjamini-Hochberg**."
code:
  - title: "two fair rules"
    prompt: |
      Write `holm(ps, alpha=0.05)` and `bh(ps, alpha=0.05)`. Both take a list of p-values and return the sorted **positions** (starting at 0) of those that count as hits.
    starter: |
      def holm(ps, alpha=0.05):
          return [i for i, p in enumerate(ps) if p <= alpha]      # no correction at all

      def bh(ps, alpha=0.05):
          return [i for i, p in enumerate(ps) if p <= alpha]

      ps = [0.001, 0.04, 0.012, 0.2, 0.03]
      print("holm:", holm(ps))
      print("bh:  ", bh(ps))
    solution: |
      def holm(ps, alpha=0.05):
          hits, m = [], len(ps)
          for rank, i in enumerate(sorted(range(m), key=lambda i: ps[i])):
              if ps[i] > alpha / (m - rank):
                  break
              hits.append(i)
          return sorted(hits)

      def bh(ps, alpha=0.05):
          m, last = len(ps), 0
          order = sorted(range(m), key=lambda i: ps[i])
          for k, i in enumerate(order, start=1):
              if ps[i] <= k / m * alpha:
                  last = k
          return sorted(order[:last])

      ps = [0.001, 0.04, 0.012, 0.2, 0.03]
      print("holm:", holm(ps))
      print("bh:  ", bh(ps))
    tests: |
      assert holm(ps) == [0, 2], "Holm: 0.001 ≤ 0.05/5 and 0.012 ≤ 0.05/4, but 0.03 > 0.05/3. So the hits are at 0 and 2."
      assert bh(ps) == [0, 1, 2, 4], "BH: the fourth smallest is 0.04 ≤ 4/5 × 0.05. So the four smallest count."
      assert holm([0.02, 0.2, 0.012]) == [2, 0] or holm([0.02, 0.2, 0.012]) == [0, 2], "Holm with three values: 0.012 and 0.02 count."
      assert holm([0.03, 0.001, 0.9]) == [1], "Return positions in the original list, not the p-values."
      assert holm([0.02, 0.021, 0.022]) == [], "Holm stops at the first failure: 0.02 > 0.05/3, so none count."
      assert bh([0.02, 0.021, 0.022]) == [0, 1, 2], "With BH, the largest k decides: 0.022 ≤ 3/3 × 0.05, so all three count, although 0.02 alone would fail."
      assert holm([]) == [] and bh([]) == [], "No tests, no hits."
    hints:
      - "Sort the positions by their p-value: `sorted(range(m), key=lambda i: ps[i])`."
      - "Holm: go from small to large and `break` at the first that fails."
      - "BH: go through all of them and remember the **last** one that passes."
reasoning:
  - kind: frame
    prompt: "\"The new design didn't work overall, but women over 45 on tablets bought 30% more!\" What do you do?"
    choices:
      - text: "Launch it for this group."
        why: "Who knows how many groups were looked at before this one turned up?"
      - text: "Note it as an idea, ask how many segments were checked, and test exactly this group with new people."
        correct: true
        why: "If it's real, it will show again. If it was luck, it'll disappear."
      - text: "Ignore it."
        why: "It could be real. A fresh test costs little."
    takeaway: "Decide what you're aiming at before you shoot."
video:
  why:
    - show: "The jelly bean problem"
      say: "Do sweets cause spots? They test it. No. Then somebody says, maybe it's only the red ones? No. The blue ones? No. They go through twenty colours. And with green, bingo. Next day, it's in the newspaper. Green sweets cause spots! Nobody mentions the other nineteen."
  how:
    - show: "Twenty dice"
      say: "It's like rolling a die with twenty sides. One of the sides says, false alarm. If you roll once, you'll probably be fine. If you roll twenty times, you'd be surprised if it never came up."
      points: ["1 test: 5%", "5 tests: 23%", "20 tests: 64%", "100 tests: 99%"]
    - show: "It doesn't feel like cheating"
      say: "And the nasty thing is, it doesn't feel like cheating. You look at your test. Nothing. So you check only the new users. Nothing. Only on phones. Only in Pune. Only on weekends. Oh, look! And you honestly believe that you've discovered something. In reality you've just rolled the die forty times."
    - show: "Aim first, then shoot"
      say: "So the best protection's very simple. Say beforehand what you're aiming at. One number, one group. Write it down, with the date. You can look at everything else as well, but that's just wandering around. It gives you ideas, not results."
      points: ["Before: one main question, in writing", "After: everything else is an idea", "Good idea? Test it separately"]
    - show: "If you need to test many"
      say: "And sometimes you really have to test two hundred things. Then raise the bar. The more shots you take, the closer to the middle they've got to be. There are fair rules for that, and you'll build two of them."
  recap:
    - show: "Ask how many"
      say: "And when somebody shows you a surprising result, ask one friendly question. How many did you look at? Then watch their face."
---
## Why

Tools let you check a hundred segments in a minute. Without correction, you'll find "winners" in pure noise every week, and nobody can repeat them.

```guess
q: "A team tests 20 segments at 5%. In fact, nothing has any effect. How many \"significant\" ones do they expect on average?"
options:
  - "None"
  - "One"
  - "Five"
answer: 1
why: "20 × 5% = 1. The chance of at least one is 64%. So a single hit among twenty isn't a discovery."
```

## What

| Method | Rule | Protects against |
|---|---|---|
| **Bonferroni** | Compare each p with `0.05 / m` | Any false alarm at all. Strict |
| **Holm** | Sort the p-values and compare the smallest with `0.05 / m`, the next with `0.05 / (m − 1)`, … Stop at the first that fails | The same, but finds a bit more |
| **Benjamini-Hochberg** | Find the largest `k` with `p(k) ≤ k / m × 0.05`. The first `k` count | Too large a **share** of false ones among the hits |

`m` is the number of tests, including those that found nothing.

## How

- **A decision about a launch:** one main metric. A few guardrails.
- **Few important questions (2 to 5):** Holm.
- **Searching among hundreds** (keywords, genes, error types): Benjamini-Hochberg, then confirm the hits with new data.
- Write down **how many** comparisons you made. "The best of 40 segments" is a different statement from "our planned segment".

The same trap has many names: p-hacking, the garden of forking paths, the Texas sharpshooter, who shoots first and paints the target afterwards.

## Gotcha

You also "test" when you only look. If you scroll through 30 charts and then test the most conspicuous one, it was 30 comparisons, not one.
