---
title: "Why samples vary, and why some lie"
module: 1
minutes: 11
keyidea:
  - "Another sample gives **another number**. That's normal, and you can calculate how much."
  - "More data makes chance smaller. It does nothing against **bias**."
  - "Ask of every sample: **who couldn't get in?**"
code:
  - title: "chance or bias?"
    prompt: |
      `people` is a population of 10,000. Satisfied customers are much more likely to still have the app. Write `survey(group, n)`, the share of satisfied people among `n` randomly drawn members of `group` (use `random.sample`). Then write `typical_error(group, n, truth, runs=200)`: the average distance between the survey result and `truth`.
    starter: |
      import random
      random.seed(3)
      people = []
      for _ in range(10_000):
          happy = random.random() < 0.60
          has_app = random.random() < (0.9 if happy else 0.3)
          people.append({"happy": happy, "has_app": has_app})
      truth = sum(p["happy"] for p in people) / len(people)

      def survey(group, n):
          return 0

      def typical_error(group, n, truth, runs=200):
          return 0

      app_users = [p for p in people if p["has_app"]]
      print(f"truth: {truth:.3f}")
      for n in (25, 100, 400, 1600):
          print(n, "everyone:", round(typical_error(people, n, truth), 3), " app only:", round(typical_error(app_users, n, truth), 3))
    solution: |
      import random
      random.seed(3)
      people = []
      for _ in range(10_000):
          happy = random.random() < 0.60
          has_app = random.random() < (0.9 if happy else 0.3)
          people.append({"happy": happy, "has_app": has_app})
      truth = sum(p["happy"] for p in people) / len(people)

      def survey(group, n):
          return sum(p["happy"] for p in random.sample(group, n)) / n

      def typical_error(group, n, truth, runs=200):
          return sum(abs(survey(group, n) - truth) for _ in range(runs)) / runs

      app_users = [p for p in people if p["has_app"]]
      print(f"truth: {truth:.3f}")
      for n in (25, 100, 400, 1600):
          print(n, "everyone:", round(typical_error(people, n, truth), 3), " app only:", round(typical_error(app_users, n, truth), 3))
    tests: |
      assert abs(survey(people, len(people)) - truth) < 1e-9, "If you ask everybody, you get the truth exactly."
      assert len({survey(people, 50) for _ in range(20)}) > 3, "Each survey should draw new people and give slightly different results."
      a, b = typical_error(people, 100, truth), typical_error(people, 1600, truth)
      assert 0.02 < a < 0.06, "With 100 random people, the typical error should be about 4 points."
      assert b < a / 2.5, "With 16 times as many people, the error should be about a quarter."
      c, d = typical_error(app_users, 100, truth), typical_error(app_users, 1600, truth)
      assert c > 0.15 and d > 0.15, "Among app users, the error should stay near 20 points, however many you ask."
    hints:
      - "`random.sample(group, n)` draws `n` different members."
      - "The distance is `abs(survey(group, n) - truth)`. Average it over all runs."
      - "Look at the two columns: one shrinks, the other doesn't."
reasoning:
  - kind: data
    prompt: "\"90% of our users finish the course!\" The number counts everyone who opened lesson 5. What's wrong?"
    choices:
      - text: "Nothing, 90% is great."
        why: "Look at who's in the denominator."
      - text: "Those who gave up before lesson 5 aren't counted."
        correct: true
        why: "That's survivorship. Start with everyone who enrolled, and the number will look quite different."
      - text: "The sample is too small."
        why: "We don't know that. A larger one would have the same problem."
    takeaway: "More data makes you more precise. Only better data makes you right."
video:
  why:
    - show: "One spoon of soup"
      say: "You're cooking a big pot of soup. Do you have to drink the whole pot to know if there's enough salt? No. One spoon. But only if you've stirred it first. If all the salt's at the bottom, then even a bucket from the top won't tell you."
      points: ["Stirred: one spoon is enough", "Not stirred: a bucket won't help"]
  how:
    - show: "Every spoon's a bit different"
      say: "Now, if you take five spoons, they'll taste a tiny bit different. That's chance. It doesn't mean anything's wrong. The bigger the spoon, the smaller the difference. And that's something that we can work out."
    - show: "But who's in the spoon?"
      say: "The other thing's far worse. Suppose you ask your customers how happy they are. In the app. Who answers? The ones who still have the app. The angry ones deleted it last month. You could ask a million people, and you'd still be wrong. Only much more confidently."
    - show: "The planes that came back"
      say: "There's a famous story from the war. They looked at the planes that came back, and marked where the bullet holes were. The wings were full of them. So, more armour on the wings? No, said a clever man called Wald. Put it where there are no holes. The planes that got hit there didn't come back."
      points: ["Holes on the wings: they survived", "No holes on the engine: those are missing", "What you don't see matters"]
  recap:
    - show: "One question"
      say: "So always ask one question. Who couldn't be in this data, even if they'd wanted to? It's the most valuable question in the whole of statistics. And it needs no maths at all."
---
## Why

Almost all data is a sample: this month's users, the people who answered, the orders that were completed. You need to tell two things apart: harmless wobble and a systematic mistake.

```guess
q: "A survey in the app gets 50,000 answers, and 92% are satisfied. How certain is it that 92% of all customers are satisfied?"
options:
  - "Very certain, with 50,000 answers"
  - "Not at all: those who left never saw the survey"
  - "Certain to within 1%"
answer: 1
why: "The size makes the number precise, but about the wrong group. Satisfied people stay, and those who stay get asked."
```

## What

| | Chance (sampling error) | Bias |
|---|---|---|
| Comes from | Who happened to be picked | How they were picked |
| Direction | Sometimes too high, sometimes too low | Always the same way |
| More data | Helps | Doesn't help |
| Can be calculated | Yes, standard error | Hardly, you have to think |

Common kinds of bias:

- **Survivorship:** you only see those who are left.
- **Self-selection:** the very happy and the very angry answer.
- **Convenience:** you ask those you can reach easily.
- **Timing:** a test on a Monday says little about a Saturday.

## How

1. **Whom** do I want to say something about?
2. **How** did somebody get into this data? Follow the way step by step.
3. **Who's missing,** and would they have answered differently?
4. Compare the sample with what you know: age, city, app or web.
5. If you can, choose **at random** and follow up with those who don't answer. 300 random people beat 50,000 volunteers.

## Gotcha

Random doesn't mean "without a plan". If you ask "just anybody" in front of the station, you ask commuters. Random means that everyone had a known chance of being picked, and the computer drew the names.
