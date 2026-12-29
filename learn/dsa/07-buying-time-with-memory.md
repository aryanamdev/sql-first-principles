---
title: "Buying time with memory"
module: 0
minutes: 11
keyidea:
  - "Work that's **repeated** can be stored. Work out once, look up often."
  - "**Prefix sums** answer \"total from here to there\" in one step after one pass of preparation."
  - "A **cache** needs a key that contains everything the answer depends on."
code:
  - title: "how many stretches make k?"
    prompt: |
      Write `count_stretches(xs, k)`: the number of stretches of neighbouring items (at least one) whose sum is `k`. The numbers can be negative. Go through the list only once.
    starter: |
      def count_stretches(xs, k):
          count = 0
          for i in range(len(xs)):
              for j in range(i + 1, len(xs) + 1):
                  if sum(xs[i:j]) == k:        # correct, but adds up everything again and again
                      count += 1
          return count

      print(count_stretches([3, 4, -7, 1, 3, 3], 7))
    solution: |
      def count_stretches(xs, k):
          seen = {0: 1}                 # the running total before the first item
          total = count = 0
          for x in xs:
              total += x
              count += seen.get(total - k, 0)
              seen[total] = seen.get(total, 0) + 1
          return count

      print(count_stretches([3, 4, -7, 1, 3, 3], 7))
    tests: |
      def slow(xs, k): return sum(sum(xs[i:j]) == k for i in range(len(xs)) for j in range(i + 1, len(xs) + 1))
      for xs, k in [([3, 4, -7, 1, 3, 3], 7), ([1, 1, 1], 2), ([0, 0, 0], 0), ([], 0), ([5], 5), ([2, -2, 2, -2], 0), ([1, 2, 3], 7)]:
          assert count_stretches(xs, k) == slow(xs, k), f"For {xs} and k = {k}, expected {slow(xs, k)} but got {count_stretches(xs, k)}."
      class Counting(list):
          looks = 0
          def __getitem__(self, i):
              x = super().__getitem__(i); Counting.looks += len(x) if isinstance(i, slice) else 1; return x
          def __iter__(self):
              for x in super().__iter__(): Counting.looks += 1; yield x
      count_stretches(Counting([1, -1] * 100), 0)
      assert Counting.looks <= 1000, f"Correct, but it looked at items {Counting.looks:,} times for a list of 200. Use the running total and a dict."
    hints:
      - "A stretch adds up to `k` if the running total now minus an earlier one equals `k`."
      - "Count in a dict how often each running total has appeared. Look first, then store."
      - "Start with `{0: 1}`, for stretches that begin at the first item."
reasoning:
  - kind: better
    prompt: "A dashboard asks for \"sales between two dates\" thousands of times a day. Yesterday's data never changes. What do you store?"
    choices:
      - text: "The result for every possible pair of dates."
        why: "That's over 66,000 pairs for one year, and it grows quadratically."
      - text: "One running total per day, plus today's orders added live."
        correct: true
        why: "One subtraction answers any period, and there's just one new row per day."
      - text: "Nothing, computers are fast."
        why: "It adds up the same old orders thousands of times."
    takeaway: "If you're asked the same thing twice, write the answer down once."
video:
  why:
    - show: "The step counter"
      say: "Your phone counts steps. At noon it says four thousand. At six it says nine thousand. How many did you walk in the afternoon? You don't count them again. Nine minus four. Five thousand. You've just used one of the neatest tricks in computing."
  how:
    - show: "Write down the running total"
      say: "Someone keeps asking, how much did we sell between the third and the seventeenth? And between the fifth and the ninth? You could add it up each time. Or, you go through the list once and write down the running total for each day. From then on, every answer's one subtraction."
      points: ["Sales: 5, 3, 8, 2", "Running total: 0, 5, 8, 16, 18", "Days 2 to 3: 16 − 5 = 11"]
    - show: "The zero at the start"
      say: "Notice the zero at the front. It looks silly. But without it, you'd need a special rule for, from the very first day. That little zero saves you an if, and probably a bug."
    - show: "Never work it out twice"
      say: "The second trick's even simpler. Somebody asks you, what's thirty seven times forty three? You work it out. A minute later they ask again. You're not going to do it again, are you? You remember. In code, that's a dict. Seen that question before? Then here's the answer."
    - show: "What does it cost?"
      say: "It costs memory. And sometimes it costs the truth. If the sales change, then your running totals are wrong. So before you store something, ask, how often is it read, and how often does it change?"
      points: ["Often read, rarely changed: store it", "Always changing: work it out again"]
  recap:
    - show: "Look for déjà vu"
      say: "So look for déjà vu in your code. The same sum, the same question, the same search. That's where the time's going."
---
## Why

Slow programs rarely do difficult things. They do easy things far too often. Memory is usually cheap compared with waiting.

```guess
q: "A list has a million numbers, and you get 1,000 questions of the kind \"sum from i to j\". How much work is it with prefix sums?"
options:
  - "Up to a billion steps"
  - "About a million steps once, then two lookups for each question"
  - "None"
answer: 1
why: "Preparing takes one pass. After that, each answer is `prefix[j] − prefix[i]`. Adding up each time would take up to 1,000 × 1,000,000 steps."
```

## What

**Prefix sums:** `prefix[i]` is the sum of the first `i` items.

```python
prefix = [0]
for x in xs:
    prefix.append(prefix[-1] + x)

def total(i, j):            # items i to j - 1
    return prefix[j] - prefix[i]
```

**Memoisation:** a function remembers its answers.

```python
from functools import cache

@cache
def slow(n):
    ...
```

| Trick | Preparation | Each question | Memory |
|---|---|---|---|
| Add up each time | none | `O(n)` | `O(1)` |
| Prefix sums | `O(n)` | `O(1)` | `O(n)` |
| Table for every pair | `O(n²)` | `O(1)` | `O(n²)` |

The middle one is nearly always the right compromise.

## How

Prefix sums plus a hash map solve a famous puzzle: **how many stretches add up to k?** If the running total is now `t`, then every earlier running total of `t − k` marks the start of such a stretch. So count how often each running total has appeared.

It works with negative numbers too, where a sliding window fails.

## Gotcha

A cache without a limit is a memory leak. `functools.cache` never forgets anything. For long-running programs use `lru_cache(maxsize=10_000)`. And if the answer depends on the user, then the user belongs in the key.
