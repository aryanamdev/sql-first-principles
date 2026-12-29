---
title: "Does it cause it, or just go with it?"
module: 3
minutes: 11
keyidea:
  - "To say \"A causes B\", compare with what would have happened **without A**. You never see that directly."
  - "Look for the third one: a **confounder** that drives both."
  - "A random experiment is best. Without one: compare like with like, and be modest."
code:
  - title: "compare like with like"
    prompt: |
      In this world, a coupon really brings 5 points more buyers. But regular customers get it far more often, and they buy more anyway. Each row is a dict with `regular`, `coupon` and `bought` (each `True` or `False`). Write

      - `naive(rows)`: share of buyers with a coupon minus share without.
      - `adjusted(rows)`: calculate that difference separately for regulars and for the others, then average the two, weighted by the size of the group.
    starter: |
      import random
      random.seed(2)
      rows = []
      for _ in range(40_000):
          regular = random.random() < 0.3
          coupon = random.random() < (0.8 if regular else 0.1)
          bought = random.random() < (0.50 if regular else 0.10) + (0.05 if coupon else 0)
          rows.append({"regular": regular, "coupon": coupon, "bought": bought})

      def naive(rows):
          return 0

      def adjusted(rows):
          return 0

      print(f"naive:    {naive(rows):+.3f}")
      print(f"adjusted: {adjusted(rows):+.3f}   (truth: +0.050)")
    solution: |
      import random
      random.seed(2)
      rows = []
      for _ in range(40_000):
          regular = random.random() < 0.3
          coupon = random.random() < (0.8 if regular else 0.1)
          bought = random.random() < (0.50 if regular else 0.10) + (0.05 if coupon else 0)
          rows.append({"regular": regular, "coupon": coupon, "bought": bought})

      def share(rows):
          return sum(r["bought"] for r in rows) / len(rows)

      def naive(rows):
          return share([r for r in rows if r["coupon"]]) - share([r for r in rows if not r["coupon"]])

      def adjusted(rows):
          total = 0
          for kind in (True, False):
              group = [r for r in rows if r["regular"] == kind]
              total += naive(group) * len(group) / len(rows)
          return total

      print(f"naive:    {naive(rows):+.3f}")
      print(f"adjusted: {adjusted(rows):+.3f}   (truth: +0.050)")
    tests: |
      assert 0.28 < naive(rows) < 0.36, "The naive difference should be about +0.32, more than six times the truth."
      assert 0.03 < adjusted(rows) < 0.07, "Compared like with like, the coupon should bring about +0.05."
      small = [{"regular": g, "coupon": c, "bought": b} for g, c, b, n in
               [(True, True, True, 3), (True, True, False, 1), (True, False, True, 1), (True, False, False, 1),
                (False, True, True, 1), (False, True, False, 1), (False, False, False, 12)] for _ in range(n)]
      assert abs(adjusted(small) - (0.25 * 6 + 0.5 * 14) / 20) < 1e-9, "Weight each group's difference by the number of people in the group (here 6 and 14)."
    hints:
      - "A helper for the share of buyers makes both functions short."
      - "`adjusted` can call `naive` for each of the two groups."
      - "Weighted: difference × size of the group ÷ all rows."
reasoning:
  - kind: frame
    prompt: "Employees who took the training get promoted more often. The head of HR concludes that the training works. What do you ask first?"
    choices:
      - text: "\"How long is the training?\""
        why: "Interesting, but it doesn't touch the conclusion."
      - text: "\"Who gets to take part? Were those people already on their way up?\""
        correct: true
        why: "If managers send their best people, they'd have been promoted anyway. Compare with similar people who applied but didn't get a place."
      - text: "\"What does it cost?\""
        why: "First you need to know whether it has any effect."
    takeaway: "Always ask what would have happened otherwise."
video:
  why:
    - show: "The fire brigade"
      say: "The more fire engines there are at a fire, the greater the damage. That's true, you can look it up. So should we send fewer fire engines? Of course not. Big fires get more fire engines, and big fires do more damage. The fire's behind both of them."
  how:
    - show: "The world you can't see"
      say: "The real question's always the same. What would've happened otherwise? This customer got the discount, and she bought something. But would she have bought it anyway? You can't know. You'd need a second world, in which everything's the same, only without the discount."
      points: ["With discount: she bought", "Without: nobody knows", "We need a stand-in"]
    - show: "A stand-in"
      say: "So we look for a stand-in for that second world. Somebody who's as similar as possible, but who didn't get the discount. And there it is, the problem. The ones who get a discount are often different from the start. They're regular customers. They open their emails."
    - show: "Toss a coin"
      say: "That's why the coin's so brilliant. If a coin decides who gets it, then both groups are the same in everything. Age, mood, loyalty, even in things that you've never thought of. Then there's only one difference left. That's the entire secret of an A B test."
    - show: "If you can't toss a coin"
      say: "Sometimes you can't. You can't make people smoke. Then compare like with like. Old customers with old, new ones with new. It's honest work, but you can only balance the things that you know about. So speak a bit more quietly. It suggests. It doesn't prove."
  recap:
    - show: "Three questions"
      say: "So when someone says, this is because of that, ask three things. Could it be the other way round? What could be driving both? And what would've happened otherwise? You'll be the most annoying person in the meeting, and the most useful."
---
## Why

Companies spend money in order to **cause** something. If you confuse signs with causes, you make everyone do what your best customers do, and wonder why nothing changes.

```guess
q: "Customers who use the wish list buy three times as much. The team wants to push everyone towards the wish list. What will probably happen?"
options:
  - "Everyone buys three times as much"
  - "Little: people who plan to buy a lot are the ones who make lists"
  - "Sales drop"
answer: 1
why: "The list is a sign of the intention, not its cause. An experiment with half of the users would show how much it really adds."
```

## What

| Pattern | Picture | Example |
|---|---|---|
| Cause | A → B | Shorter page load → more purchases |
| Reversed | A ← B | Ill people take medicine, so "medicine makes you ill" |
| **Confounder** | A ← C → B | Heat → ice cream, heat → sunburn |
| **Selection** (collider) | A → S ← B | Only successful founders get interviewed |

**Counterfactual:** what would have happened to the same people without A.

## How

From strong to weak:

1. **Randomised experiment.** Chance decides.
2. **Natural experiment.** Something from outside decides almost at random: the app broke on Android for two days.
3. **Before and after, with a comparison group** (difference in differences): Pune changed, Nagpur didn't. Compare the two *changes*.
4. **Compare like with like:** the same age, the same number of earlier orders. It only helps against what you've measured.
5. **Plain correlation.** Gives ideas.

**Which things do I hold constant?** Those that came **before** A and influence both. Not those that A changes itself, or you erase the effect.

## Gotcha

More control variables aren't always better. If you look only at hospital patients, two illnesses that have nothing to do with each other can seem connected, because either one is enough to bring you there. Selecting by a **result** creates connections that don't exist.
