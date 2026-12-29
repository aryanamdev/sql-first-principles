---
title: "Binary search, and guessing the answer"
module: 5
minutes: 11
keyidea:
  - "Binary search needs a **yes/no question** that flips exactly once: no, no, no, yes, yes."
  - "You can search for the **answer itself**: \"Is 40 enough?\" is often much easier than \"What's the smallest?\""
  - "Keep one sentence true all the time (the **invariant**). Then you won't be off by one."
code:
  - title: "how fast must Momo eat?"
    prompt: |
      Momo chooses a speed `k` (bananas per hour). Each hour she takes **one** pile and eats at most `k` from it. If the pile is finished sooner, she waits for the rest of the hour.

      - `hours(piles, k)`: how many hours does she need?
      - `slowest(piles, h)`: the smallest whole `k` with which she's finished within `h` hours (`h` ≥ number of piles). Use binary search.
    starter: |
      CHECKS = 0

      def hours(piles, k):
          global CHECKS
          CHECKS += 1
          return 0

      def slowest(piles, h):
          k = 1
          while hours(piles, k) > h:      # tries every speed
              k += 1
          return k

      print(slowest([3, 6, 7, 11], 8))
    solution: |
      CHECKS = 0

      def hours(piles, k):
          global CHECKS
          CHECKS += 1
          return sum((p + k - 1) // k for p in piles)

      def slowest(piles, h):
          low, high = 0, max(piles)       # 0 is too slow, max is always enough
          while high - low > 1:
              mid = (low + high) // 2
              if hours(piles, mid) <= h:
                  high = mid
              else:
                  low = mid
          return high

      print(slowest([3, 6, 7, 11], 8))
    tests: |
      assert hours([3, 6, 7, 11], 4) == 8, "With 4 per hour: 1 + 2 + 2 + 3 = 8 hours. Round up for each pile."
      assert hours([10], 10) == 1 and hours([11], 10) == 2, "10 bananas at 10 per hour take 1 hour, 11 take 2."
      for piles, h, want in [([3, 6, 7, 11], 8, 4), ([30, 11, 23, 4, 20], 5, 30), ([30, 11, 23, 4, 20], 6, 23), ([1], 1, 1), ([1000], 3, 334), ([5, 5], 100, 1)]:
          assert slowest(piles, h) == want, f"For {piles} in {h} hours, expected {want} but got {slowest(piles, h)}."
      CHECKS = 0
      assert slowest([10**6] * 3, 6) == 500_000, "Three piles of a million in 6 hours: 500,000 per hour."
      assert CHECKS <= 40, f"Right, but with {CHECKS:,} checks. With binary search, about 20 are enough."
    hints:
      - "Rounding up without decimals: `(p + k - 1) // k`."
      - "`low = 0` is certainly too slow. `high = max(piles)` is certainly enough, because then each pile takes one hour."
      - "If `mid` is enough, `high = mid`. If not, `low = mid`."
reasoning:
  - kind: tool
    prompt: "The app has crashed since some time last week. There have been 500 commits since then. How do you find the culprit?"
    choices:
      - text: "Read all 500."
        why: "That takes days."
      - text: "`git bisect`: test the one in the middle and halve. About 9 tests."
        correct: true
        why: "\"Does it crash?\" flips from no to yes just once. That's all binary search needs."
      - text: "Undo everything."
        why: "Then a week's work is gone, and the cause is still unknown."
    takeaway: "If it's easy to check and flips only once, guess in the middle."
video:
  why:
    - show: "The bakery's oven"
      say: "How hot does the oven have to be for the bread to be done in half an hour? You could work it out, with a lot of physics. Or you try. A hundred degrees? Not done. Three hundred? Done, a bit too much. Two hundred? Done. One fifty? Not. After ten attempts, you know it very precisely. And you haven't understood any physics at all."
  how:
    - show: "It flips just once"
      say: "Why does that work? Because it flips just once. Too cold, too cold, too cold, and then hot enough, for ever. If you've got that, you can always ask in the middle, and throw away half. It doesn't even need a list."
      points: ["no no no yes yes yes", "Ask in the middle", "Half is gone"]
    - show: "Guess the answer"
      say: "And that's the trick that makes people stare in interviews. Momo, a monkey, wants to eat all of the bananas before the guards come back. How fast does she have to eat, at least? Very hard to calculate directly. But if I tell you, four an hour, can you check that? Easily. So guess, check, halve."
      points: ["Hard: \"What's the smallest speed?\"", "Easy: \"Is 4 enough?\"", "So: guess and check"]
    - show: "The sentence that's always true"
      say: "And now the off by one errors. Everybody makes them. My remedy is one sentence. Low is always too small. High is always enough. Before the loop, that has to be true. After each step, that still has to be true. And when they're next to each other, then high's the answer."
      points: ["low: too small, always", "high: enough, always", "Neighbours? high is the answer"]
      code: |
        while high - low > 1:
            mid = (low + high) // 2
            if enough(mid): high = mid
            else:           low = mid
  recap:
    - show: "Look for the words"
      say: "So if you read, the smallest that's still enough, or, the largest that still fits, then look for the question that flips once. After that, it's six lines, and they're always the same."
---
## Why

Many optimisation problems sound hard: smallest capacity, shortest time, greatest distance. Checking a proposed answer is often simple. Then you can guess, and halve.

```guess
q: "You're looking for the smallest whole number between 1 and 1 billion that's enough. Checking takes 1 second. How long does it take at most?"
options:
  - "About 16 minutes"
  - "About 30 seconds"
  - "Up to 30 years"
answer: 1
why: "2³⁰ is just over a billion, so 30 questions are enough. Trying them all would take over 30 years."
```

## What

**In a sorted list,** Python has it built in:

```python
from bisect import bisect_left
i = bisect_left(xs, 40)          # first position with a value ≥ 40
```

**For the answer:**

```python
def smallest(enough, low, high):
    """low is too small, high is enough."""
    while high - low > 1:
        mid = (low + high) // 2
        if enough(mid): high = mid
        else:           low = mid
    return high
```

| Task | The question that flips once |
|---|---|
| Ship everything within 5 days, smallest truck | "Is capacity 40 enough for 5 days?" |
| Which commit broke it? | "Is the error in this commit?" (`git bisect`) |
| Square root | "Is m × m ≥ n?" |
| How many users can the server take? | "Is it still fast enough with 800?" |

## How

1. Can I check a proposed answer quickly?
2. Does it flip only once? If 40 is enough, is everything above it enough as well?
3. Find a `low` that's certainly too small, and a `high` that's certainly enough.
4. For decimals: repeat 60 to 100 times instead of waiting for equality.

## Gotcha

If the answer doesn't flip exactly once, you'll get **some** result without a warning. Check it on a small example, by trying everything. In languages with fixed-size numbers, `low + high` can also overflow. In Python, it can't.
