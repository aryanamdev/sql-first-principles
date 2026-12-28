---
title: "Recursion, greedy and dynamic programming"
module: 5
minutes: 12
keyidea:
  - "**Recursion** solves a problem using a smaller version of itself. It needs a **base case** and progress towards it."
  - "**Greedy** takes the best-looking step and never looks back. It is fast, and right only when you can argue why."
  - "**Dynamic programming** is recursion that remembers: solve each smaller problem once and reuse the answer."
code:
  - title: "fewest coins"
    prompt: |
      Write `fewest_coins(coins, amount)`. Return the smallest number of coins that makes the amount exactly, or `None` if it's impossible. Each coin may be used as often as you like.
    starter: |
      def fewest_coins(coins, amount):
          # greedy: biggest coin first. Try to break it with 1, 3, 4 and 6
          count = 0
          for c in sorted(coins, reverse=True):
              count += amount // c
              amount %= c
          return count if amount == 0 else None

      print(fewest_coins([1, 3, 4], 6))
    solution: |
      def fewest_coins(coins, amount):
          best = [0] + [None] * amount
          for a in range(1, amount + 1):
              options = [best[a - c] for c in coins if c <= a and best[a - c] is not None]
              if options:
                  best[a] = min(options) + 1
          return best[amount]

      print(fewest_coins([1, 3, 4], 6))
    tests: |
      assert fewest_coins([1, 3, 4], 6) == 2, "3 + 3 is two coins. The greedy way finds three."
      assert fewest_coins([1, 5, 10], 27) == 5, "10 + 10 + 5 + 1 + 1 is five coins."
      assert fewest_coins([5, 10], 3) is None, "3 can't be made from 5 and 10."
      assert fewest_coins([2], 0) == 0, "Zero needs no coins."
    hints:
      - "Let `best[a]` be the fewest coins for the amount `a`, with `best[0] = 0`."
      - "For each `a`, try every coin as the **last** one: `best[a - c] + 1`."
reasoning:
  - kind: concept
    prompt: "A thief can carry 10 kg. Items: A (6 kg, ₹60), B (5 kg, ₹50), C (5 kg, ₹50), and D (6 kg, ₹66). Taking the best value per kg first gives D alone, ₹66. What does this show?"
    choices:
      - text: "Greedy works, since D has the best value per kg."
        why: "It fills 6 kg, leaves 4 kg empty and earns less than possible."
      - text: "Greedy fails here: B and C fill 10 kg for ₹100. Whole items need dynamic programming."
        correct: true
        why: "Taking D blocks a better pair. DP asks, for each capacity, the best value with or without each item."
      - text: "No method can find the best answer."
        why: "DP finds it easily for sizes like this."
    takeaway: "Before trusting greedy, try to break it with a small example. If you can, reach for DP."
video:
  why:
    - show: "How many people are ahead of you?"
      say: "You're in a long queue, and you can't see the front. So you tap the person ahead of you, and ask, how many people are ahead of you? They don't know either. So they tap the next one. And so on, until someone says, nobody, I'm first. And then the answers come back. One. Two. Three. Until it reaches you."
  how:
    - show: "That's recursion"
      say: "Everyone did one tiny thing. Ask the next person, and add one. And one person knew the answer without asking. You need both of those. A smaller version of the same question, and a place to stop."
      points: ["Ask a smaller question", "Add your bit", "Someone must know the answer: the base case"]
      code: |
        def ahead(person):
            if person.is_first: return 0
            return 1 + ahead(person.next)
    - show: "Trust it"
      say: "The hard part's in your head. You'll want to follow it all the way down. Don't. Just trust that the smaller one gives the right answer, and ask only, if I had that, could I finish? That bit of trust is the whole skill."
    - show: "Guess the answer, then check it"
      say: "Here's another trick, and it surprises people. You already know how to find a word in a dictionary by halving. You can do that with answers, too. What's the smallest boat that gets all these boxes across in five trips? Guess a size. Does it work? Try smaller. Doesn't? Try bigger. As long as a bigger boat never makes things worse, you can halve your way to it."
      points: ["Guess a capacity", "Does it fit in 5 trips?", "Yes: try smaller", "No: try bigger"]
    - show: "The greedy way"
      say: "Now, greedy. Take the best thing in front of you, and never look back. With real money that works beautifully. To give seventy rupees, hand over a fifty, then a twenty. But invent some odd coins, one, three and four, and ask for six. Greedy says four, one, one. Three coins. But three and three is only two."
      points: ["Coins 1, 3, 4. Make 6.", "Greedy: 4 + 1 + 1 = 3 coins", "Best: 3 + 3 = 2 coins"]
    - show: "Remember what you worked out"
      say: "So when greedy lets you down, try everything, but don't be silly about it. To make six, the last coin was a one, a three or a four. So what's the best way to make five, or three, or two? Work each of those out once, and write it down. That's dynamic programming. A scary name for keeping notes."
      points: ["Best for 6 = 1 + smallest of", "best for 5, best for 3, best for 2", "Work each out once", "Write it down"]
    - show: "Five questions to ask"
      say: "And there's a recipe. What am I solving, in one sentence? What was the last choice? Which smaller answers do I need? Where does it stop? And in what order do I fill in the table? If you can answer those, the code's only ten lines."
  recap:
    - show: "Slow and correct first"
      say: "Always write the slow, obvious version first. Get it right. Then notice which questions you're asking twice, and start remembering. That's how it's really done. Nobody sees the clever one straight away."
    - show: "You've got the whole toolbox"
      say: "That's the course. You've met the rows of boxes, the drawers, the trees and the maps. From here on it's practice. One problem a day, on paper first. You'll be surprised how quickly it stops being scary."
---
## Why

Some problems have too many possibilities to try one by one. These techniques are the main ways to cut them down, and they show up in interviews because they show how you think.

```guess
q: "Coins of 1, 3 and 4. What's the fewest coins that make 6?"
options:
  - "3 coins: 4 + 1 + 1"
  - "2 coins: 3 + 3"
  - "1 coin"
answer: 1
why: "Always taking the biggest coin gives you three. The greedy way looks sensible and is wrong here. Dynamic programming tries every last coin."
```

## What

| Technique | Idea | Use when |
|---|---|---|
| Recursion | Same problem, smaller | Trees, nested data, divide and conquer |
| Binary search on the answer | Guess an answer, test it, halve | A yes/no test that flips once |
| Greedy | Best local choice, no regrets | You can prove a swap never helps |
| Dynamic programming | Store answers to smaller problems | The same smaller problem keeps coming back |

## How

**Fewest coins to make an amount.** Greedy fails for coins 1, 3, 4 and amount 6, so use DP:

```python
def fewest_coins(coins, amount):
    best = [0] + [float("inf")] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a:
                best[a] = min(best[a], best[a - c] + 1)
    return best[amount]

fewest_coins([1, 3, 4], 6)    # 2
```

The five questions:

1. **State:** `best[a]` = fewest coins that make `a`.
2. **Choice:** which coin was last?
3. **Recurrence:** `best[a] = 1 + min(best[a - c])`.
4. **Base case:** `best[0] = 0`.
5. **Order:** small amounts first.

**Binary search on the answer:** the smallest ship capacity that moves all packages in `d` days.

```python
def min_capacity(weights, d):
    def fits(cap):
        days, load = 1, 0
        for w in weights:
            if load + w > cap: days, load = days + 1, 0
            load += w
        return days <= d
    lo, hi = max(weights), sum(weights)
    while lo < hi:
        mid = (lo + hi) // 2
        if fits(mid): hi = mid
        else: lo = mid + 1
    return lo
```

It works because if a capacity fits, every larger one does too.

**When greedy is right:** to attend as many meetings as possible, always pick the one that **ends** first. Any other first choice ends later, so swapping it for this one never hurts.

## Gotcha

Plain recursion for Fibonacci takes exponential time, because `fib(30)` recomputes the same values over a million times. Add `@functools.cache` and it becomes linear. And very deep recursion hits a limit (about 1,000 calls in Python), so use a loop for long chains.
