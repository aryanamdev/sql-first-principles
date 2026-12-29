---
title: "Recursion without fear"
module: 5
minutes: 11
keyidea:
  - "Two parts: a **base case** that's solved at once, and a step that makes the problem **smaller**."
  - "Trust it: assume the smaller call works, and only write **this one step**."
  - "**Backtracking**: choose, go on, take it back."
code:
  - title: "boxes and combinations"
    prompt: |
      Write

      - `depth(comments)`: how deeply the comments are nested. `comments` is a list of dicts with `"replies"` (again such a list). An empty list has depth 0.
      - `pay_exactly(prices, budget)`: all selections of prices that make up exactly `budget`, as lists in the order given. Each price may be used once. Prices are positive.
    starter: |
      def depth(comments):
          return 0

      def pay_exactly(prices, budget):
          return []

      thread = [{"replies": []}, {"replies": [{"replies": [{"replies": []}]}]}]
      print(depth(thread))
      print(pay_exactly([20, 50, 30, 100], 100))
    solution: |
      def depth(comments):
          if not comments:
              return 0
          return 1 + max(depth(c["replies"]) for c in comments)

      def pay_exactly(prices, budget):
          result, chosen = [], []
          def go(i, left):
              if left == 0:
                  result.append(chosen[:])
                  return
              if i == len(prices) or left < 0:
                  return
              chosen.append(prices[i])
              go(i + 1, left - prices[i])
              chosen.pop()
              go(i + 1, left)
          go(0, budget)
          return result

      thread = [{"replies": []}, {"replies": [{"replies": [{"replies": []}]}]}]
      print(depth(thread))
      print(pay_exactly([20, 50, 30, 100], 100))
    tests: |
      assert depth([]) == 0 and depth([{"replies": []}]) == 1, "Without comments 0, with comments but no replies 1."
      assert depth(thread) == 3, "The deepest chain has 3 levels. Take the maximum of all branches, not the sum."
      def s(r): return sorted(map(tuple, r))
      assert s(pay_exactly([20, 50, 30, 100], 100)) == [(20, 50, 30), (100,)], "100 can be made from 20 + 50 + 30, or from 100 alone."
      assert pay_exactly([20, 50], 60) == [], "60 is impossible: an empty list."
      assert s(pay_exactly([5, 5, 10], 10)) == [(5, 5), (10,)], "The two fives are different items, and each may be used once."
      r = pay_exactly([10, 20, 30, 40], 50)
      assert s(r) == [(10, 40), (20, 30)], "Expected [10, 40] and [20, 30]. If your lists are empty, store a copy: chosen[:]."
      import time
      t = time.perf_counter(); r = pay_exactly([50 + i for i in range(40)], 100)
      assert time.perf_counter() - t < 2, "Too slow with 40 prices. Stop as soon as the budget is exceeded."
    hints:
      - "`depth`: 1 for this level, plus the greatest depth among the replies."
      - "`pay_exactly`: for each price there are two branches, with it and without it."
      - "Stop at `left == 0` (a hit), and if `left < 0` or there are no prices left."
reasoning:
  - kind: bug
    prompt: "A recursive function that lists folders works on your computer. On the server it stops with a `RecursionError`. What's the most likely reason?"
    choices:
      - text: "The server has too little disk space."
        why: "That would be a different error."
      - text: "A link points to a folder above it, so the function walks in circles."
        correct: true
        why: "Folders with links aren't a tree but a graph. Remember which ones you've visited, or don't follow links."
      - text: "Python on the server is older."
        why: "The limit has been about 1,000 for ages."
    takeaway: "Know the smallest case, make it smaller, and trust the rest."
video:
  why:
    - show: "The queue at the cinema"
      say: "You're standing in a long queue at the cinema, and you'd like to know which place you're in. You can't see the front. So you ask the person ahead of you, which place are you? He doesn't know either, so he asks the one ahead of him. The very first says, I'm number one. And then the answer comes back. Two. Three. Four. Everyone's only added one. That's recursion."
  how:
    - show: "Someone has to know"
      say: "Two things have to be right. Somebody has to know the answer without asking. That's the person at the very front. If he's missing, they'll ask each other for ever. And every question has to get closer to the front. That's all there is."
      points: ["The first one: knows it at once", "Everyone else: asks, and adds 1", "Each question gets closer to the front"]
    - show: "Don't look down"
      say: "And now the most important advice. Don't try to follow all of it in your head. You'll get dizzy. Just assume that the person ahead of you gives you the correct answer. Then what do you have to do? Add one. Finished. It's a little like delegating. You trust, and you do your own bit."
    - show: "Boxes in boxes"
      say: "When do you need it? When things are nested. Folders inside folders. Comments on comments. A box, with boxes in it. How much does a box weigh? Its own contents, plus whatever the boxes inside weigh. And how much do they weigh? Well, that's the same question."
    - show: "Try it out, and take it back"
      say: "And there's a second big use. Trying things out. In a sudoku, you put a seven here, just to see. You go on. It doesn't work. So you take the seven away again and try an eight. Choose, go on, take it back. That's called backtracking."
      points: ["Choose", "Go on", "Take it back"]
  recap:
    - show: "Write down three things"
      say: "Before you begin, write down three things. What does my function return? When's it trivial? And how does it get smaller? Then the code almost writes itself."
---
## Why

Files, menus, organisation charts, JSON and sentences are all nested, to any depth. A loop doesn't know how deep it has to go. A function that calls itself doesn't need to know.

```guess
q: "What happens with `def f(n): return n + f(n - 1)`?"
options:
  - "It returns the sum"
  - "It calls itself until Python stops with a `RecursionError`"
  - "It returns 0"
answer: 1
why: "There's no base case. Nobody ever says \"I'm the first\". With `if n == 0: return 0` at the beginning, it works."
```

## What

```python
def weight(box):
    """Weight of a box, including everything in the boxes inside."""
    return box["own"] + sum(weight(b) for b in box["inside"])
```

Where's the base case? A box without boxes inside: the sum of nothing is 0.

**Backtracking**, here all selections:

```python
def selections(items):
    result, chosen = [], []
    def go(i):
        if i == len(items):
            result.append(chosen[:])      # a copy!
            return
        go(i + 1)                         # without this one
        chosen.append(items[i])           # choose
        go(i + 1)                         # go on
        chosen.pop()                      # take it back
    go(0)
    return result
```

| Pattern | Number of results |
|---|---|
| Every selection | `2ⁿ` |
| Every order | `n!` |
| Halving | `log n` levels |

## How

1. Write down in one sentence what the function returns.
2. Base case: the smallest input, often empty or one item.
3. Step: which smaller problem helps me, and what do I add?
4. Check: does each call really get smaller?

**Pruning** makes backtracking usable: stop as soon as you see that it can't work any more. For a sudoku, that's the difference between seconds and centuries.

**Depth:** every open call needs memory. Python allows about 1,000. For anything that can go deeper, use a loop with your own stack.

## Gotcha

`result.append(chosen)` without a copy stores the same list each time. In the end you've got a hundred references to one empty list. Write `chosen[:]`.
