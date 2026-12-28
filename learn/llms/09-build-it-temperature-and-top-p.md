---
title: "Build it: temperature and top-p"
module: 2
minutes: 13
keyidea:
  - "**Temperature** divides the scores before softmax. Below 1 sharpens the choice, above 1 flattens it."
  - "**Top-p** keeps the smallest group of likely tokens whose chances add up to `p`, and drops the long tail."
  - "Neither makes an answer truer. Newer models may limit these settings, so check the documentation."
code:
  - title: "make the choice yourself"
    prompt: |
      Write `with_temperature(scores, t)`, which returns probabilities, and `top_p(probs, p)`, which returns the **positions** that stay, most likely first.
    starter: |
      import math

      def with_temperature(scores, t):
          return scores

      def top_p(probs, p):
          return []

      for t in (0.5, 1, 2):
          print(t, [round(x, 2) for x in with_temperature([3, 2, 1], t)])
      print(top_p([0.1, 0.6, 0.25, 0.05], 0.8))
    solution: |
      import math

      def with_temperature(scores, t):
          exps = [math.exp(s / t) for s in scores]
          total = sum(exps)
          return [e / total for e in exps]

      def top_p(probs, p):
          order = sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)
          kept, total = [], 0
          for i in order:
              kept.append(i)
              total += probs[i]
              if total >= p:
                  break
          return kept

      for t in (0.5, 1, 2):
          print(t, [round(x, 2) for x in with_temperature([3, 2, 1], t)])
      print(top_p([0.1, 0.6, 0.25, 0.05], 0.8))
    tests: |
      a, b = with_temperature([3, 2, 1], 0.5), with_temperature([3, 2, 1], 2)
      assert abs(sum(a) - 1) < 1e-9, "Probabilities should add up to 1."
      assert abs(a[0] - 0.867) < 0.002, "At t = 0.5 the first should be about 0.87. Divide each score by t before math.exp."
      assert a[0] > b[0], "A lower temperature should favour the top choice more."
      assert top_p([0.1, 0.6, 0.25, 0.05], 0.8) == [1, 2], "0.6 + 0.25 reaches 0.8, so positions [1, 2] stay."
      assert top_p([0.9, 0.1], 0.5) == [0], "One token already reaches 0.5, so only [0] stays."
    hints:
      - "Only one thing changes from softmax: `math.exp(s / t)`."
      - "`sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)` gives positions from most to least likely."
      - "Add positions until the running total is at least `p`, then stop."
reasoning:
  - kind: better
    prompt: "You need ten different slogans, and the model keeps giving near-copies. What works best?"
    choices:
      - text: "Set the temperature as high as it goes."
        why: "You get odd words before you get different ideas."
      - text: "Ask for ten slogans in one prompt, each with a different angle, and name the angles."
        correct: true
        why: "In one answer it can see what it already wrote, and you control what \"different\" means."
      - text: "Ask the same question ten times."
        why: "Each answer is made without seeing the others, so the favourites come back."
    takeaway: "For variety, change what you ask before you change how it's sampled."
video:
  why:
    - show: "The same cafe every day"
      say: "You know someone who orders the same thing, every single day. And you know someone who'll order something they can't even pronounce. Same menu, same person at the till. The only difference is how willing they are to pick the less obvious thing."
  how:
    - show: "One small division"
      say: "Here's how it works inside. The model gives each word a score. Before we turn those into chances, we divide by the temperature. A small number makes the gaps bigger, so the favourite wins nearly every time. A big number squeezes everybody together, and then odd things get a chance."
      points: ["Low: the favourite wins", "1: as the model learned it", "High: odd words get a chance"]
    - show: "Cut off the tail"
      say: "There's a second way. Line them up from likely to unlikely, and add up their chances until you've got ninety percent. Keep those. Throw away the rest. So you still get variety, but never something completely mad. That's top p."
    - show: "Safe isn't true"
      say: "But please don't think that turning it down makes it honest. If its favourite answer's wrong, then at zero it'll be wrong every single time. Very consistently."
  recap:
    - show: "Now build it"
      say: "You'll write both in the exercise, in a few lines. Then play with the number, and watch the chances move. That's the best way to get a feeling for it."
---
## Why

The model returns a chance for every possible token. Something has to choose. Always taking the top one makes text repetitive. Choosing freely sometimes picks nonsense.

```guess
q: "You ask for the capital of Australia at temperature 0, and the model's favourite is \"Sydney\". What do you get if you ask ten times?"
options:
  - "Canberra at least once"
  - "Sydney, very probably ten times"
  - "An error"
answer: 1
why: "Temperature 0 takes the favourite. If the favourite is wrong, you get the same wrong answer again and again. Being consistent isn't being correct."
```

## What

```
p_i = e^(score_i / T) / sum(e^(score / T))
```

Scores 3, 2, 1:

| T | first | second | third |
|---|---|---|---|
| 0.5 | 0.87 | 0.12 | 0.02 |
| 1 | 0.67 | 0.24 | 0.09 |
| 2 | 0.51 | 0.31 | 0.19 |

**Top-p (nucleus sampling):** sort by probability, keep tokens until the total reaches `p`, then rescale so they add up to 1.

## How

| Task | Choose |
|---|---|
| Extract fields, classify | Low |
| Write, brainstorm | Medium to high |
| Several different ideas | Ask for five different ideas in one prompt: better control than temperature |

Change either temperature or top-p, not both at once. Otherwise you won't know which one helped. Some current models steer behaviour with an **effort** setting instead and don't let you change sampling freely.

## Gotcha

Even at temperature 0 the output can vary a little between calls, because of how the calculations are run in parallel on different machines. If you need identical output, store it.
