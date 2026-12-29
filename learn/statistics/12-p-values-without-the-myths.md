---
title: "p-values without the myths"
module: 2
minutes: 10
keyidea:
  - "The p-value says how **surprising the data** would be if nothing were different. Nothing more."
  - "It is **not** the probability that you're right, and not the size of the effect."
  - "How much you should believe a result also depends on **how plausible it was before**."
code:
  - title: "how many winners are cats?"
    prompt: |
      Write `false_share(ideas, good, alpha=0.05, power=0.8)`: the share of false alarms among all "winners" that you can expect. Then write `twice(ideas, good, ...)`: the same share if every winner has to win a **second**, independent test as well. If there are no winners at all, return 0.
    starter: |
      def false_share(ideas, good, alpha=0.05, power=0.8):
          return 0

      def twice(ideas, good, alpha=0.05, power=0.8):
          return 0

      for good in (50, 10, 2):
          print(f"{good} of 100 ideas are good: {false_share(100, good):.0%} of the winners are false, after a second test {twice(100, good):.0%}")
    solution: |
      def false_share(ideas, good, alpha=0.05, power=0.8):
          found = good * power
          false = (ideas - good) * alpha
          return false / (found + false) if found + false else 0

      def twice(ideas, good, alpha=0.05, power=0.8):
          return false_share(ideas, good, alpha ** 2, power ** 2)

      for good in (50, 10, 2):
          print(f"{good} of 100 ideas are good: {false_share(100, good):.0%} of the winners are false, after a second test {twice(100, good):.0%}")
    tests: |
      assert abs(false_share(100, 10) - 0.36) < 1e-9, "10 good ideas of 100: 4.5 false winners of 12.5 = 36%."
      assert abs(false_share(100, 100)) < 1e-9, "If all ideas are good, no winner is false."
      assert abs(false_share(100, 0) - 1) < 1e-9, "If no idea is good, all winners are false."
      assert false_share(100, 0, alpha=0) == 0, "No winners at all: return 0."
      assert abs(false_share(1000, 100) - 0.36) < 1e-9, "Only the proportion of good ideas matters, not the number."
      assert abs(twice(100, 10) - 0.225 / (6.4 + 0.225)) < 1e-9, "To win twice by chance: 0.05 × 0.05. To be found twice: 0.8 × 0.8. That leaves about 3.4% false winners."
    hints:
      - "Winners that are real: `good * power`. False ones: `(ideas - good) * alpha`."
      - "Two independent tests: multiply the probabilities."
reasoning:
  - kind: concept
    prompt: "A small test of a cheap, plausible idea gives p = 0.08, interval −0.2 to +4 points. What do you recommend?"
    choices:
      - text: "Drop it, it isn't significant."
        why: "0.08 isn't proof against the idea. Most of the interval is on the positive side."
      - text: "Collect more data, or launch it if a mistake would be cheap and easy to undo."
        correct: true
        why: "The decision depends on costs and benefits, not only on a border of 5%."
      - text: "Report p = 0.05."
        why: "That would be a lie, and it wouldn't change what the data says."
    takeaway: "It measures surprise, not truth and not size."
video:
  why:
    - show: "The burglar alarm"
      say: "Your alarm goes off in the middle of the night. It's a good one. It only goes off by mistake once in twenty nights. So is there a ninety five percent chance that there's a burglar in your kitchen? No! In your street, there's been one burglar in ten years. It's the cat."
  how:
    - show: "What it really says"
      say: "A p-value's just like that alarm. It says, if there's no burglar, how often would I ring like this? It doesn't say how likely the burglar is. Those are two completely different questions. And nearly everybody mixes them up. Even professors do."
      points: ["It says: how odd, if nothing's there", "It doesn't say: how likely that something is"]
    - show: "How often are there burglars?"
      say: "To know whether to grab the frying pan, you need to know one more thing. How common are burglars around here? In a team that tests a hundred ideas, and only ten are any good, quite a few of the winners will be cats. You'll calculate that in a minute, and you'll be surprised."
    - show: "Four sentences to avoid"
      say: "So here are the sentences that you shouldn't say. We're ninety five percent sure. We've proved it. There's no effect. It's highly significant, so it's a big effect. All four sound right, and all four are wrong."
    - show: "What to say instead"
      say: "Say it like this instead. If the pages were equally good, we'd rarely see such a gap. Our best guess is one point more, probably between nought point four and one point six. It takes three seconds longer, and it's true."
  recap:
    - show: "Be kind"
      say: "And when a colleague says it wrongly, be kind. Everyone's done it. Just ask, and how large is it?"
---
## Why

Hardly any number is used so often and misread so often. The mistake costs money: teams believe in effects that were only luck, and give up on ideas that needed more data.

```guess
q: "p = 0.04. What does that mean?"
options:
  - "There's a 4% chance that the result is wrong"
  - "If there were no difference, we'd see a gap at least this large in 4% of cases"
  - "The effect is 4% in size"
answer: 1
why: "It starts from \"no difference\" and describes the data. How likely the idea itself is can't be read from it."
```

## What

| Sentence | Verdict |
|---|---|
| "95% certain that B is better" | Wrong. That depends on how plausible it was before |
| "p = 0.30, so there's no effect" | Wrong. Perhaps there was too little data |
| "p = 0.001, so it's a big effect" | Wrong. With many users, tiny effects are clear too |
| "p = 0.049 works, p = 0.051 doesn't" | Nonsense. The evidence is almost identical |
| "A gap like this would be rare by chance" | Right |

## How

**How many winners are real?** 100 ideas are tested, 10 of them really work. False alarms 5%, power 80%:

```
real effects found:   10 × 80% = 8
false alarms:         90 × 5%  = 4.5
winners in total:               12.5
of which false:                 4.5 / 12.5 = 36%
```

Over a third of the winners are luck, although everybody worked with "95%". That's why a surprising result deserves a second test, and an extraordinary one needs very good evidence.

**A good report:** size, interval, number of people, and what was decided beforehand. The p-value comes last.

## Gotcha

"Not significant" is often read as "doesn't work". Look at the interval. If it runs from −1 to +9 points, then it may well be excellent. You just don't know yet.
