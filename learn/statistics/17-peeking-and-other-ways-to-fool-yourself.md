---
title: "Peeking, and other ways to fool yourself"
module: 4
minutes: 10
keyidea:
  - "If you look every day and stop at the first \"significant\" moment, your 5% error turns into **20 to 30%**."
  - "Decide the end **beforehand**, or use a method made for peeking."
  - "The first days are special: **novelty** fades. Run whole weeks."
code:
  - title: "build a machine that fools itself"
    prompt: |
      Both versions in this world are **exactly equal**. `z(a, b, n)` returns how many standard errors apart they are after `n` people in each group. Write `false_alarms(looks, runs=400)`: the share of tests in which `abs(z) > 1.96` on **at least one** look. In each test, 100 people per group arrive between two looks.
    starter: |
      import random
      random.seed(4)

      def z(a, b, n):
          p = (a + b) / (2 * n)
          se = (2 * p * (1 - p) / n) ** 0.5
          return (a - b) / n / se if se else 0

      def buyers():                      # how many of 100 new people buy (10% on both sides)
          return sum(random.random() < 0.10 for _ in range(100))

      def false_alarms(looks, runs=400):
          return 0

      for looks in (1, 5, 20):
          print(f"{looks:>2} looks: {false_alarms(looks):.0%} false winners")
    solution: |
      import random
      random.seed(4)

      def z(a, b, n):
          p = (a + b) / (2 * n)
          se = (2 * p * (1 - p) / n) ** 0.5
          return (a - b) / n / se if se else 0

      def buyers():                      # how many of 100 new people buy (10% on both sides)
          return sum(random.random() < 0.10 for _ in range(100))

      def false_alarms(looks, runs=400):
          fooled = 0
          for _ in range(runs):
              a = b = 0
              for look in range(1, looks + 1):
                  a += buyers()
                  b += buyers()
                  if abs(z(a, b, look * 100)) > 1.96:
                      fooled += 1
                      break
          return fooled / runs

      for looks in (1, 5, 20):
          print(f"{looks:>2} looks: {false_alarms(looks):.0%} false winners")
    tests: |
      one, twenty = false_alarms(1, 600), false_alarms(20, 400)
      assert 0.02 < one < 0.09, f"With a single look, about 5% false winners are expected. You got {one:.0%}."
      assert twenty > 0.15, f"With 20 looks, it should be about 25%. You got {twenty:.0%}. Add the new buyers to the old ones, and check after every look."
      assert twenty < 0.40, f"{twenty:.0%} is too many. Count each test only once, even if several looks are significant (break)."
    hints:
      - "In each test: `a = b = 0`, then a loop over the looks. Add `buyers()` to both sides."
      - "After look number `look`, there are `look * 100` people in each group."
      - "At the first `abs(z(...)) > 1.96`: count it, and `break`."
reasoning:
  - kind: frame
    prompt: "A test ends without an effect on sales. The product manager writes: \"Success: time on page +8%!\" What do you say?"
    choices:
      - text: "Great, at least something."
        why: "Nobody asked for time on page beforehand. Perhaps people simply can't find the button."
      - text: "\"Our main metric was sales, and there we found nothing. We can note the time on page as an idea for the next test.\""
        correct: true
        why: "That's honest, and it keeps your future results believable."
      - text: "\"Then let's drop the main metric.\""
        why: "Then every test wins in the end, and none of them means anything."
    takeaway: "Decide the end before the beginning, and keep to it."
video:
  why:
    - show: "Heads or tails, until I win"
      say: "Let's bet. I toss a coin, and I say that it's magic, it likes heads. And I'm allowed to stop whenever I want. So I toss, and toss, and at some point heads is ahead by a good bit. Stop! You see? Magic. You'd never accept that. But that's exactly what happens in companies, every day, with a dashboard."
  how:
    - show: "Every look is a ticket"
      say: "The numbers wobble. Up and down, all the time. Each time that you look, that's another ticket in the lottery. Look once at the end, that's one ticket. Look every day for a month, that's thirty of them. And you'll stop at the very moment when luck's on your side."
      points: ["One look: 5% false alarms", "Ten looks: nearly 20%", "Every day for a month: 25% and more"]
    - show: "But may I at least look?"
      say: "So can't you look at all? You can. Look whether something's broken. If the new page crashes, then stop, please. But don't look in order to declare a winner. That's only allowed at the end, on the day that you wrote down."
    - show: "If you can't wait"
      say: "And if your boss really can't wait, there are proper methods for it. They make the bar much higher at the beginning. If something's so good that it even clears that, then you may stop early. Your testing tool probably has them. They're called sequential tests."
    - show: "Shiny and new"
      say: "There's something else. On the first day, everybody clicks on the new button. Because it's new! After two weeks, nobody notices it any more. Or it's the other way round. People complain, and then they get used to it. So wait until the excitement's over."
  recap:
    - show: "You're the easiest to fool"
      say: "A clever man called Feynman once said that you mustn't fool yourself, and that you're the easiest person to fool. He's right. Not because you're dishonest, but because you'd so like it to work. That's what all of these rules are for."
---
## Why

Most wrong test results come from honest people. They look at the numbers, hope a little, and stop at the best moment. The method has to protect you from yourself.

```guess
q: "A test is planned for 4 weeks. After 6 days, the tool says \"significant, +12%\". What do you do?"
options:
  - "Stop and launch it"
  - "Keep going until the planned end"
  - "Stop, and test again"
answer: 1
why: "Early on, large swings are normal, and the biggest are often luck. If it's real, it'll still be there after four weeks, usually somewhat smaller."
```

## What

| Trap | What happens | Protection |
|---|---|---|
| **Peeking** | Stopping at a lucky moment | Fixed end or a sequential method |
| **Metric switching** | "Sales didn't rise, but time on page did!" | Main metric in writing |
| **Fishing in segments** | The best of 40 groups wins | Treat it as an idea, test again |
| **Novelty** | Everybody tries out the new thing | Run longer, look at new users separately |
| **Winner's curse** | Significant effects from small tests are too large on average | Expect less, repeat |
| **Half weeks** | Weekends behave differently | Only whole weeks |

## How

If you want to be able to stop early:

- **Group sequential:** 3 to 5 planned looks, with stricter limits at the beginning.
- **Always-valid methods** (sequential tests, confidence sequences): you may look at any time, and the intervals are wider in return.
- **Bayesian** tools don't automatically save you either: anyone who stops at the first "95% better" also gets more false winners.

Whatever happens: write down the plan, the result and the decision, **including the tests that failed**. In a year, that's worth more than any single winner.

## Gotcha

"Not significant yet, let's run it for another week" is peeking as well. If you only extend when you don't like the result, you're giving chance extra tries.
