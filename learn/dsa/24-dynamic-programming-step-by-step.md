---
title: "Dynamic programming, step by step"
module: 5
minutes: 12
keyidea:
  - "First write it **recursively**: what are the options for the **last** step?"
  - "If the same questions keep coming up, **store the answers**. That's the whole of dynamic programming."
  - "Four decisions: **state, step, base case, order**."
code:
  - title: "jobs and typing mistakes"
    prompt: |
      Write

      - `best_income(jobs)`: `jobs[i]` is the pay for evening `i`. You may never work on two evenings in a row. What's the most you can earn?
      - `edits(a, b)`: the smallest number of steps (insert, delete or replace a letter) to turn `a` into `b`.
    starter: |
      from functools import cache

      def best_income(jobs):
          return max(sum(jobs[0::2]), sum(jobs[1::2]))     # every second evening. Can you break it?

      def edits(a, b):
          return 0

      print(best_income([500, 100, 100, 700]))
      print(edits("kitten", "sitting"))
    solution: |
      from functools import cache

      def best_income(jobs):
          before, best = 0, 0            # best until the day before yesterday, best until yesterday
          for pay in jobs:
              before, best = best, max(best, before + pay)
          return best

      def edits(a, b):
          row = list(range(len(b) + 1))
          for i, x in enumerate(a, 1):
              diagonal, row[0] = row[0], i
              for j, y in enumerate(b, 1):
                  diagonal, row[j] = row[j], diagonal if x == y else 1 + min(diagonal, row[j], row[j - 1])
          return row[-1]

      print(best_income([500, 100, 100, 700]))
      print(edits("kitten", "sitting"))
    tests: |
      for jobs, want in [([500, 100, 100, 700], 1200), ([2, 7, 9, 3, 1], 12), ([], 0), ([5], 5), ([5, 9], 9), ([4, 1, 1, 9, 1], 13)]:
          assert best_income(jobs) == want, f"For {jobs}, expected {want} but got {best_income(jobs)}. You may also rest for two evenings in a row."
      for a, b, want in [("kitten", "sitting", 3), ("", "abc", 3), ("abc", "", 3), ("same", "same", 0), ("flaw", "lawn", 2), ("Pune", "June", 1), ("ab", "ba", 2)]:
          assert edits(a, b) == want, f"From '{a}' to '{b}', expected {want} but got {edits(a, b)}."
      import time
      t = time.perf_counter()
      best_income([i % 7 for i in range(400)]); edits("abcde" * 30, "badce" * 30)
      assert time.perf_counter() - t < 3, "Correct, but too slow. Store the answers (for example with @cache), so that each question is solved only once."
    hints:
      - "`best_income`: for each evening the larger of \"without\" (best until yesterday) and \"with\" (pay + best until the day before yesterday)."
      - "`edits`: write it recursively with `i` and `j` (how many letters are left of a and b), and put `@cache` above it."
      - "Base cases: if one text is empty, the length of the other one is the answer."
reasoning:
  - kind: concept
    prompt: "You have an idea for a state, but the result is sometimes too large. What do you check first?"
    choices:
      - text: "Whether `@cache` works."
        why: "It does. It just returns what your state asks for."
      - text: "Whether the state contains everything that the future depends on."
        correct: true
        why: "If something is missing, different situations share the same answer. Imagine the friend who takes over: what does he have to know?"
      - text: "Whether the numbers are too large."
        why: "Python's whole numbers have no upper limit."
    takeaway: "Look at the last step, and never answer the same question twice."
video:
  why:
    - show: "Climbing stairs"
      say: "There's a staircase with ten steps. You can take one or two at a time. How many ways are there to get to the top? Don't start counting. Think about your last step. You came from step nine, or from step eight. So it's the ways to nine, plus the ways to eight. Done. Well, almost. How many ways are there to nine?"
  how:
    - show: "Always the same questions"
      say: "If you simply let that run, you'll ask for step eight twice. For step seven, three times. For step one, dozens of times. With fifty steps, billions of times. And the answer's always the same! So write it down. That's all. That's the big, scary dynamic programming."
      points: ["Ways to 10 = ways to 9 + ways to 8", "Step 8: asked twice", "Step 1: asked 55 times", "Write it down: once each"]
    - show: "What do I need to know?"
      say: "The hard part's finding out what I need to know. That's called the state. Imagine that you fall asleep in the middle, and a friend takes over. What's the least that you have to tell him? For the stairs, only, I'm on step seven. How I got there, he doesn't need to know."
      points: ["The least your friend must know", "Stairs: the step", "Rucksack: which item, how much room"]
    - show: "With or without"
      say: "Then the typical question. This job tonight. Do I take it or not? If I take it, I get the money, but I'm too tired tomorrow. If I don't, I keep what I've got so far. I look at both of them, and take the better one. With or without. You'll see that in half of all problems."
      points: ["With: money + best until the day before yesterday", "Without: best until yesterday", "Take the larger"]
    - show: "From the bottom up"
      say: "At the end, you can turn it round. You don't start at the top and ask your way down. You start at step one, and fill in a table. It's the same thing, only without the risk of falling down too many levels."
  recap:
    - show: "Four words"
      say: "So remember four words. State, step, base, order. If you've got those four, you can write it down. And if you get stuck, then it's nearly always the first one."
---
## Why

Many problems have an enormous number of combinations and very few **different** subproblems. If you solve each of them once, centuries turn into milliseconds: comparing texts, planning, finding the best selection.

```guess
q: "Fibonacci without storing needs over a billion calls for `n = 45`. With storing?"
options:
  - "About half a billion"
  - "46"
  - "About 2,000"
answer: 1
why: "There are only 46 different questions: `f(0)` to `f(45)`. Every other call was a repetition."
```

## What

**Stage 1: recursive.** Correct, but slow.

```python
def ways(n):
    if n <= 1: return 1
    return ways(n - 1) + ways(n - 2)
```

**Stage 2: with a memory.** One line more.

```python
@cache
def ways(n): ...
```

**Stage 3: a table from the bottom up.** No recursion.

```python
def ways(n):
    a, b = 1, 1
    for _ in range(n - 1):
        a, b = b, a + b
    return b
```

| Decision | Stairs | Similarity of two texts |
|---|---|---|
| State | Step `n` | The first `i` letters of a, the first `j` of b |
| Step | `n−1` or `n−2` | Delete, insert or replace |
| Base case | 1 way for 0 and 1 | Against empty text: delete everything |
| Order | From small to large | Row by row |

## How

**Edit distance** (how many typing steps from "kitten" to "sitting"): look at the last letters.

- Equal? Then it costs nothing: `d(i−1, j−1)`.
- Otherwise 1 + the smallest of: delete `d(i−1, j)`, insert `d(i, j−1)`, replace `d(i−1, j−1)`.

Spell checkers, `diff` and the comparison of DNA are based on this.

Start with stage 2. It's easy to check and usually fast enough. Stage 3 is for when the recursion gets too deep, or memory gets tight.

## Gotcha

If your state is missing something, the memory returns the answer to a **different** question. If a rule says "never two nights in a row", then the state has to know whether yesterday was taken. If in doubt, compare with trying everything.
