---
title: "Experiments you can trust"
module: 4
minutes: 11
keyidea:
  - "**Random assignment** makes the groups alike in everything, known and unknown, so a difference must come from the change or from luck."
  - "Decide the **metric, the smallest effect worth having and the sample size** before you start. Smaller effects need far more people."
  - "Don't stop early because it looks good. **Peeking** repeatedly turns luck into \"wins\"."
code:
  - title: "how many people?"
    prompt: |
      Write `sample_size(before, after)`, the number of people **per group**, with the rule of thumb `16 × p × (1 − p) ÷ d²`. `p` is the average of both rates, `d` their difference. Round up.
    starter: |
      import math

      def sample_size(before, after):
          return 0

      print(sample_size(0.04, 0.05))
      print(sample_size(0.04, 0.044))
    solution: |
      import math

      def sample_size(before, after):
          p, d = (before + after) / 2, after - before
          return math.ceil(16 * p * (1 - p) / d ** 2)

      print(sample_size(0.04, 0.05))
      print(sample_size(0.04, 0.044))
    tests: |
      assert abs(sample_size(0.04, 0.05) - 6876) <= 1, "From 4% to 5% you need about 6,876 per group."
      assert 40200 < sample_size(0.04, 0.044) < 40300, "From 4% to 4.4% you need about 40,236 per group."
      assert sample_size(0.05, 0.04) == sample_size(0.04, 0.05), "A drop needs as many people as a rise of the same size."
      assert isinstance(sample_size(0.1, 0.2), int), "Return a whole number: people don't come in halves."
    hints:
      - "`p = (before + after) / 2` and `d = after - before`."
      - "`math.ceil` rounds up to a whole number."
reasoning:
  - kind: bug
    prompt: "A test was planned for 14 days. On day 3 the new version is ahead with p = 0.03, and the team wants to ship. What do you advise?"
    choices:
      - text: "Ship. It is below 0.05."
        why: "The 5% promise holds for one look at the planned end. Checking daily and stopping at the first good day raises false alarms several times over."
      - text: "Keep it running to day 14, unless a guardrail shows harm."
        correct: true
        why: "Early leads often shrink, and three days miss the weekend. If early stopping matters, plan it beforehand with a sequential method."
      - text: "Restart the test with more users."
        why: "There's nothing wrong with the test. It just isn't finished."
    takeaway: "Decide when to stop before you start."
video:
  why:
    - show: "Two pots of the same tea"
      say: "You want to know if ginger makes your tea better. You make it with ginger on Sunday, when everyone's relaxed, and without on Monday morning. Sunday's tea wins. Was it the ginger? Or was it Sunday?"
    - show: "Same day, same people, one difference"
      say: "To be fair, you'd make both pots at the same time, and hand them out by tossing a coin. Now the only thing that's different is the ginger. That's an A/B test. That's truly all it is."
  how:
    - show: "Why a coin?"
      say: "Why not just pick the groups yourself? Because you'd be unfair without meaning to. A coin doesn't know who's rich, who's in a hurry, or who loves ginger. So all of that gets shared out evenly, even the things you never thought of."
      points: ["Random groups are alike", "In what you know", "And in what you don't"]
    - show: "How small a win do you care about?"
      say: "Before you begin, ask, what's the smallest improvement worth having? If you want to spot a tiny change, you'll need a huge number of people. It's like listening for a whisper. The quieter it is, the longer you've got to listen."
      points: ["From 4% to 5%: about 6,700 per group", "From 4% to 4.4%: about 39,000 per group"]
    - show: "Don't open the oven"
      say: "Then leave it alone. This is the hard part. You'll want to look every day, and stop as soon as it's winning. But the numbers bounce about, and if you keep looking, sooner or later you'll catch it on a lucky bounce. Opening the oven every two minutes doesn't bake the cake."
      points: ["Fix the end date", "Look at the result once", "Stop early only for harm"]
    - show: "Watch what you might break"
      say: "And choose something you mustn't damage. The new page sells more, wonderful. But did returns go up as well? Did it get slower? A win that breaks something else isn't a win."
  recap:
    - show: "Most ideas lose"
      say: "Now let me prepare you. Most of your ideas won't work. That's true for everybody, even at the best companies in the world. It isn't failure. You found out cheaply, rather than expensively."
    - show: "Write it down first"
      say: "So before your next test, write one line. If this number moves by this much, we'll do that. Put the date on it. You'll thank yourself later."
---
## Why

Before-and-after comparisons mix your change with everything else that happened: a festival, a price cut elsewhere, better weather. Comparing people who chose something with people who didn't mixes in who they are. Randomising removes both problems.

```guess
q: "You want to detect half as big an improvement as before. How many more people do you need?"
options:
  - "Twice as many"
  - "Four times as many"
  - "The same number"
answer: 1
why: "The needed sample grows with 1 ÷ (effect)². Small effects are like whispers: you've got to listen much longer."
```

## What

An **A/B test** assigns people at random to the current version (control) or the new one (treatment), at the same time, and compares one metric chosen in advance.

- **Significance level** (often 5%): how often you accept a false alarm when nothing changed.
- **Power** (often 80%): how often you detect the effect if it is really there.
- **Minimum detectable effect:** the smallest change worth finding.

## How

**Sample size.** For a conversion rate `p` and a difference `d`, at 5% and 80%, a good approximation per group is:

```
n ≈ 16 × p × (1 - p) / d²       (p = average of the two rates)

4% → 5%    (d = 0.01):   about 6,900 per group
4% → 4.4%  (d = 0.004):  about 40,000 per group
```

Exact calculators give slightly smaller numbers. Halving the effect needs four times the people.

**Running it:**

1. Write down the hypothesis, main metric, guardrails, sample size and end date.
2. Randomise by **person**, not by visit, so nobody sees both versions.
3. Run whole weeks, so weekdays and weekends are both covered.
4. Check the split. If you planned 50/50 and got 52/48 with 100,000 people, assignment is broken. Fix that before reading any result.
5. Look at the result once, at the end. Report the difference and its range.

**Ways to fool yourself:** peeking and stopping early, switching the metric afterwards, slicing until a segment wins, and trusting a first-week jump caused by novelty.

## Gotcha

"Not significant" does not mean "no effect". Look at the interval. If it runs from -0.1 to +0.2 points, you know any effect is small. If it runs from -3 to +4, you have learned almost nothing and needed more people.
