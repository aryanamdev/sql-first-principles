---
title: "Comparing groups"
module: 2
minutes: 10
keyidea:
  - "Compare the difference with its own wobble. If chance alone often produces a gap this big, you have learned little."
  - "A **p-value** is how often you'd see a gap at least this big **if there were no real difference**. It is not the probability that you are right."
  - "Test 20 things and expect about one false alarm at the 5% level. Decide what you're testing before you look."
code:
  - title: "let chance play"
    prompt: |
      Find out for yourself how often chance produces a gap. Both groups below have the **same** true rate. Write `share_of_big_gaps(gap, runs)`: simulate `runs` experiments with `one_gap()`, and return the share in which the difference is at least `gap`.
    starter: |
      import random
      random.seed(7)

      def one_gap(n=500, rate=0.10):
          a = sum(random.random() < rate for _ in range(n)) / n
          b = sum(random.random() < rate for _ in range(n)) / n
          return abs(a - b)

      def share_of_big_gaps(gap, runs=400):
          return 0

      print("gap of 1 point or more:", share_of_big_gaps(0.01))
      print("gap of 5 points or more:", share_of_big_gaps(0.05))
    solution: |
      import random
      random.seed(7)

      def one_gap(n=500, rate=0.10):
          a = sum(random.random() < rate for _ in range(n)) / n
          b = sum(random.random() < rate for _ in range(n)) / n
          return abs(a - b)

      def share_of_big_gaps(gap, runs=400):
          return sum(one_gap() >= gap for _ in range(runs)) / runs

      print("gap of 1 point or more:", share_of_big_gaps(0.01))
      print("gap of 5 points or more:", share_of_big_gaps(0.05))
    tests: |
      small, big = share_of_big_gaps(0.01), share_of_big_gaps(0.05)
      assert 0.45 < small < 0.8, "A gap of 1 point or more should appear in well over half of the experiments, although nothing is different."
      assert big < 0.05, "A gap of 5 points should be very rare."
      assert share_of_big_gaps(0) == 1, "Every experiment has a gap of at least 0. Return a share between 0 and 1."
    hints:
      - "Call `one_gap()` `runs` times and count how often the result is at least `gap`."
      - "`sum(condition for _ in range(runs)) / runs` gives you the share."
reasoning:
  - kind: ai
    prompt: "An AI assistant analysed a campaign across 20 cities and reports: \"The campaign worked in Nagpur (p = 0.04). Recommend scaling there.\" The other 19 cities showed nothing. What is wrong?"
    choices:
      - text: "Nothing: 0.04 is below 0.05."
        why: "That threshold is for one test planned in advance, not the best of 20."
      - text: "With 20 cities, about one false alarm is expected. Nagpur is probably luck until a fresh test confirms it."
        correct: true
        why: "The assistant looked at 20 results and reported the winner. Run the campaign again in Nagpur, with a control group, before spending more."
      - text: "The p-value should have been 0.01."
        why: "A stricter threshold helps, but the core problem is hiding how many things were tried."
    takeaway: "When someone shows you a surprising result, ask how many results they looked at."
video:
  why:
    - show: "The lucky socks"
      say: "Your friend wears blue socks to an exam, and gets a great mark. Next exam, blue socks again, another great mark. Now they're lucky socks. We laugh. But teams do this with button colours every single week."
    - show: "Is it real, or is it socks?"
      say: "The new page got five percent, and the old one got four. Is the new one better? Or did it just get slightly luckier visitors? That's the only question in this lesson."
  how:
    - show: "Suppose nothing changed"
      say: "Here's a clever way of thinking about it. Pretend there's no difference at all. The two pages are identical. How often would we still see a gap this big, by pure luck? If the answer is, all the time, then calm down. If it's hardly ever, now we're listening."
      points: ["Pretend: no real difference", "How often would luck do this?", "Often: not convincing", "Rarely: take it seriously"]
    - show: "That's all a p-value is"
      say: "And you've just understood the p-value. It's exactly that. How often would luck alone give me this? A p-value of point zero three means, three times in a hundred. That's all it means."
      points: ["p = 0.03", "If nothing were different,", "a gap this big shows up 3 times in 100"]
    - show: "What it isn't"
      say: "It's not the chance that you're wrong. It doesn't say the difference is large, or that anybody will care about it. With a million visitors, a tiny, useless improvement will have a beautiful p-value."
    - show: "Try twenty things"
      say: "And be careful of this one. Roll the dice twenty times, and you'll probably find something surprising. Check twenty cities, and one will look amazing, purely by luck. Then somebody writes a story to explain it."
      points: ["Test 1 thing: 5% false alarm", "Test 20 things: 64% chance of at least one"]
  recap:
    - show: "How big, and how sure?"
      say: "So don't just say, it's significant. Say how big, and how sure. Conversion went up by one point, and it could be anywhere between a tiny bit and two points. That's something a person can use."
    - show: "Decide before you look"
      say: "And write down what you're testing before you see the data. Otherwise your brain will find you some lucky socks. It's very good at that."
---
## Why

Two groups never score exactly the same. If every gap leads to a decision, you are often following luck. Comparing properly means asking how big a gap luck would produce.

```guess
q: "You test 20 things that have no effect at all, at the 5% level. How likely is at least one \"significant\" result?"
options:
  - "5%"
  - "20%"
  - "About 64%"
answer: 2
why: "1 − 0.95²⁰ = 0.64. If you look at enough things, something always looks special."
```

## What

Page A: 400 of 10,000 buy (4.0%). Page B: 500 of 10,000 buy (5.0%).

- **Difference:** 1.0 point.
- **Standard error of the difference:** `sqrt(SE_A² + SE_B²)`, here `sqrt(0.196² + 0.218²)`, about 0.29 points.
- **Ratio:** 1.0 ÷ 0.29, about 3.4 standard errors from zero. Luck rarely does that.
- **95% interval for the difference:** about 0.4 to 1.6 points.

The **p-value** answers: if A and B were truly the same, how often would we see a gap at least this big? Here, less than 1 time in 1,000.

## How

What a p-value does **not** say:

| Myth | Reality |
|---|---|
| "p = 0.03, so there's a 97% chance B is better" | It assumes no difference and asks how odd the data is |
| "p = 0.20 proves they are equal" | You may simply have too little data |
| "Significant means important" | With huge samples, tiny gaps are significant |

**Multiple comparisons.** At the 5% level, each test of nothing has a 5% false-alarm chance. With 20 independent tests, the chance of at least one is `1 - 0.95²⁰`, about 64%. Ways to cope:

1. Choose one main metric in advance.
2. Treat everything else as an idea to test again.
3. Use a stricter threshold, for example 0.05 ÷ number of tests (Bonferroni).

Report the **size and the range** first, then the p-value if anyone asks.

## Gotcha

Count independent people, not events. If 50 users make 10,000 clicks, you have 50 units, not 10,000. Treating clicks as independent makes the wobble look far too small.
