---
title: "Describing data honestly"
module: 0
minutes: 10
keyidea:
  - "The **mean** shares the total equally, so a few extreme values drag it. The **median** is the middle person."
  - "Always describe **spread** as well as the centre. Percentiles say what most, and the unluckiest, people experience."
  - "Look at the **distribution** before summarising it, and investigate an outlier before removing it."
code:
  - title: "describe it honestly"
    prompt: |
      Write `describe(xs)`, which returns a dict with `mean`, `median` and `p95`. For `p95`, sort the values and take the smallest one that at least 95% of the values don't exceed (position `ceil(0.95 × n)`, counting from 1).
    starter: |
      import math

      def describe(xs):
          return {"mean": 0, "median": 0, "p95": 0}

      waits = [20] * 18 + [40, 600]      # minutes until support replied
      print(describe(waits))
    solution: |
      import math

      def describe(xs):
          s, n = sorted(xs), len(xs)
          middle = s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2
          return {"mean": sum(s) / n, "median": middle, "p95": s[math.ceil(0.95 * n) - 1]}

      waits = [20] * 18 + [40, 600]      # minutes until support replied
      print(describe(waits))
    tests: |
      d = describe(waits)
      assert d["mean"] == 50, "The mean should be 50 (1,000 minutes for 20 people)."
      assert d["median"] == 20, "The median should be 20."
      assert d["p95"] == 40, "With 20 values, p95 is the 19th in order: 40."
      assert describe([3, 1, 2])["median"] == 2, "With 3 values, the median is the middle one after sorting."
      assert describe([4, 1, 2, 3])["median"] == 2.5, "With an even number, take the average of the two in the middle."
    hints:
      - "Sort first: `s = sorted(xs)`."
      - "The middle of an odd number of values is `s[n // 2]`. For an even number, average `s[n // 2 - 1]` and `s[n // 2]`."
      - "Python counts from 0, so the position is `math.ceil(0.95 * n) - 1`."
reasoning:
  - kind: better
    prompt: "Support says: \"Our average reply time is 2 hours, so customers are happy.\" The median is 20 minutes and p95 is 19 hours. What is the best summary?"
    choices:
      - text: "\"Average reply time is 2 hours.\""
        why: "Hardly anyone waits 2 hours. It sits between the fast majority and a very slow tail."
      - text: "\"Half of customers hear back within 20 minutes, but 1 in 20 waits 19 hours or more.\""
        correct: true
        why: "It describes both the typical experience and the bad one, and points at what to fix: the tail."
      - text: "\"Median reply time is 20 minutes.\""
        why: "True, and it hides the people having a terrible time."
    takeaway: "Say what usually happens, and how bad it gets when it doesn't."
video:
  why:
    - show: "A billionaire walks into a cafe"
      say: "There are ten people in a cafe, each earning about forty thousand a month. A billionaire walks in and orders a coffee. On average, everybody in that cafe is now fantastically rich. Go on, ask them if they feel it."
    - show: "One number for many people"
      say: "That's the trouble with describing a crowd using a single number. You have to know which number you're using, and who it's leaving out."
  how:
    - show: "The average, and the middle person"
      say: "The average takes all the money, and shares it equally. So one huge value changes it for everyone. The median lines everybody up, and asks the person in the middle. The billionaire walks in, and the median hardly notices."
      points: ["Mean: share it out equally", "Median: ask the middle person", "Lopsided data: use the median"]
    - show: "Same average, different life"
      say: "But the centre isn't enough. Two delivery apps both take thirty minutes on average. The first always takes between twenty eight and thirty two. The second one takes ten, or sixty. Same average. Which would you order dinner from?"
      points: ["App A: 28 to 32 minutes", "App B: 10 to 60 minutes", "Same average", "Very different dinner"]
    - show: "Ask about the unlucky ones"
      say: "So we talk about spread. And the friendliest way is percentiles. The ninety fifth percentile says, ninety five in a hundred people waited less than this. It tells you how bad things get for the unlucky ones. And the unlucky ones write the reviews."
      points: ["p50: the typical wait", "p95: 95 in 100 wait less than this"]
    - show: "Look at it first"
      say: "Before you calculate anything, draw it. A simple bar chart of how many fall where. Sometimes you'll see two humps, like lunch and dinner. Then the average lands in the middle, in the afternoon, when nobody's eating at all."
  recap:
    - show: "That strange dot"
      say: "And that one strange dot, far from the others? Don't delete it because it's inconvenient. Go and ask about it. Sometimes it's a typing mistake. And sometimes it's the most important thing in the data."
    - show: "Which average?"
      say: "So the next time you read, the average salary is this much, ask, which average? You'll never read the news the same way again."
---
## Why

People need one number they can hold in their head. But every summary hides something. Knowing what each one hides lets you choose the honest one.

```guess
q: "Ten people each earn ₹40,000. A billionaire joins them. Which number hardly changes?"
options:
  - "The mean"
  - "The median"
  - "Both change equally"
answer: 1
why: "The median asks the person in the middle, who still earns ₹40,000. The mean shares the billionaire's money with everybody on paper."
```

## What

Ten people earn ₹40,000 a month. Someone earning ₹1 crore walks in.

| | Before | After |
|---|---|---|
| Mean | ₹40,000 | about ₹9.5 lakh |
| Median | ₹40,000 | ₹40,000 |

- **Mean:** total ÷ count. Right when the total matters, as in budgeting.
- **Median:** the middle value. Right when you want the typical case and the data is lopsided: income, prices, waiting times.

**Spread:**

- **Range:** highest minus lowest. Two unusual values decide it.
- **Variance** is the average squared distance from the mean. Its square root, the **standard deviation**, is in the original units.
- **Percentiles:** p95 = 40 minutes means 95% of orders arrived within 40 minutes.

**Distribution:** how many values fall where. Roughly symmetrical, a long tail to the right (money, time) or several humps.

## How

1. **Plot a histogram** first.
2. **Symmetrical?** Mean and standard deviation describe it well.
3. **Long tail?** Use the median with p25, p75 and p95.
4. **Two humps?** You probably have two groups mixed together. Split them (lunch and dinner, app and web) and describe each.
5. **Outliers:** check whether each one is an error (age 250), a different thing (a wholesale order) or a real extreme. Report what you did.

A useful sentence: "Half of orders arrive within 24 minutes, and 95% within 41."

## Gotcha

You can't average percentiles. If Pune's p95 is 30 minutes and Mumbai's is 50, the combined p95 is not 40. Go back to the individual rows and compute it again.
