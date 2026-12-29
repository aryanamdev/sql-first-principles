---
title: "Is this difference real?"
module: 2
minutes: 11
keyidea:
  - "First assume that **nothing** is different. Then ask how often chance would produce such a gap."
  - "The **permutation test** does that directly: shuffle the labels and look again."
  - "Then ask the more important question: is the difference **large enough** to matter?"
code:
  - title: "shuffle the cards"
    prompt: |
      Write `p_value(a, b, runs=2000)`: the share of random shuffles in which the **distance** between the two means (either direction) is at least as large as the real one.
    starter: |
      import random
      random.seed(11)

      def mean(xs): return sum(xs) / len(xs)

      def p_value(a, b, runs=2000):
          real = abs(mean(a) - mean(b))
          return 0

      old = [31, 28, 35, 30, 33, 29, 34, 32]
      new = [27, 25, 30, 26, 29, 24, 28, 27]
      print("old and new:", p_value(old, new))
      print("same thing: ", p_value(old[:4], old[4:]))
    solution: |
      import random
      random.seed(11)

      def mean(xs): return sum(xs) / len(xs)

      def p_value(a, b, runs=2000):
          real = abs(mean(a) - mean(b))
          pot, hits = a + b, 0
          for _ in range(runs):
              random.shuffle(pot)
              gap = abs(mean(pot[:len(a)]) - mean(pot[len(a):]))
              hits += gap >= real - 1e-9
          return hits / runs

      old = [31, 28, 35, 30, 33, 29, 34, 32]
      new = [27, 25, 30, 26, 29, 24, 28, 27]
      print("old and new:", p_value(old, new))
      print("same thing: ", p_value(old[:4], old[4:]))
    tests: |
      a, b = list(old), list(new)
      p = p_value(a, b)
      assert p < 0.01, "Old and new differ clearly: chance should almost never do that (below 0.01)."
      assert a == old and b == new, "Don't change the lists you're given. Shuffle a copy."
      p = p_value([31, 28, 35, 30], [33, 29, 34, 32])
      assert 0.3 < p < 0.95, "Two halves of the same thing should give a large p-value."
      assert p_value([1, 1, 1], [1, 1, 1]) == 1, "If everything is equal, every shuffle is at least as extreme as a gap of 0."
      assert abs(p_value(new, old) - p_value(old, new)) < 0.02, "It shouldn't matter which group comes first. Use the distance (abs)."
      p = p_value([10, 10], [0] * 6, runs=3000)
      assert 0.02 < p < 0.055, "Deal the shuffled values out in the original group sizes (here 2 and 6). The answer should be about 1 in 28."
    hints:
      - "`pot = a + b` makes a new list, which you can shuffle with `random.shuffle(pot)`."
      - "The first `len(a)` values are the new group A, the rest are group B."
      - "Count with `>=`: equally large counts too."
reasoning:
  - kind: frame
    prompt: "With 20 million users, a new button gives 0.01 points more clicks, p = 0.001. The team wants to celebrate. What do you ask?"
    choices:
      - text: "\"Is it really significant?\""
        why: "Yes, p = 0.001. That isn't the question."
      - text: "\"What does 0.01 points mean in money or for users, and what does keeping the button cost?\""
        correct: true
        why: "Real and relevant are two different things. With enough people, everything becomes significant."
      - text: "\"Can we test it again?\""
        why: "You could. But even if it's confirmed, it's still tiny."
    takeaway: "First ask whether chance could do it, then whether it matters."
video:
  why:
    - show: "The tea lady"
      say: "A hundred years ago, a lady in England said she could taste whether the milk or the tea went into the cup first. The gentlemen laughed. One of them didn't. He said, let's test it. Eight cups, in random order. And she got every one of them right. Could that have been luck? One chance in seventy. So, probably not."
  how:
    - show: "Assume it's nothing"
      say: "That's still how we do it today. You see a difference. The new page sells more. And first you say, let's pretend that they're both the same. Then how often would I see a gap like this one, just from luck? If the answer's, all the time, then stay calm. If it's, hardly ever, then look closer."
    - show: "Shuffle the labels"
      say: "And here's the most beautiful way of testing it. If the page makes no difference, then the labels, old and new, don't mean anything. So I'm allowed to mix them up. I shuffle them, deal them out again, and look at the gap. And again. A thousand times."
      points: ["If nothing's different, labels don't matter", "Shuffle, deal, note the gap", "1,000 times", "How often as large as yours?"]
    - show: "Where's mine?"
      say: "Now I've got a thousand gaps that are certainly only luck. And I look, where's my real one? Is it somewhere in the middle of the crowd? Or is it standing far outside, all alone? You don't need a formula. You can see it."
    - show: "Real, but who cares?"
      say: "And then the second question, that people forget. How big is it? With ten million users, even a tiny gap is real. One extra click for every ten thousand people. Yes, it's real. And no, nobody cares."
      points: ["Real? And how large?", "Worth the cost?"]
  recap:
    - show: "You'll never need to memorise it"
      say: "If you remember the shuffling, you'll never have to learn all those tests with the strange names by heart. Most of them are only a shortcut for it, from the days before computers."
---
## Why

Two groups never score exactly the same. Before you change a product because of a gap, you should know whether shuffling cards would have done the same.

```guess
q: "In a permutation test, 430 of 1,000 shuffles give a gap at least as large as yours. What does that say?"
options:
  - "Your difference is real"
  - "Chance produces such a gap very often, so it isn't evidence of anything"
  - "It's proven that there's no difference"
answer: 1
why: "In 43% of cases, pure chance does as well. That doesn't prove the groups are equal, only that this data can't tell them apart."
```

## What

- **Null hypothesis:** the assumption that there's no difference.
- **Test statistic:** the number you look at, for example the difference of the two means.
- **p-value:** the share of the chance results that are at least as extreme as yours.

| Classic test | For | Shuffled version |
|---|---|---|
| t-test | Two means | Shuffle labels, difference of the means |
| z-test, chi-squared | Two proportions | Shuffle labels, difference of the shares |
| Mann-Whitney | Ranks, long tails | Shuffle labels, difference of the ranks |

## How

1. Calculate the real gap.
2. Put both groups in one pot, shuffle, and deal them out again in the original sizes.
3. Note the gap. Repeat 1,000 to 10,000 times.
4. Count how often it's **at least** as large as the real one. Look in both directions, unless you decided on one beforehand.
5. Report the size and the interval of the difference as well.

Usual borders such as 5% are a convention, not a law of nature. If a wrong decision is expensive, be stricter.

## Gotcha

The test assumes that the units are independent and were compared fairly. If one group was measured in December and the other in May, shuffling won't help you: the season is in the data.
