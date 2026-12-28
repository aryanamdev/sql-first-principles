---
title: "Cost: counting steps with Big-O"
module: 0
minutes: 9
keyidea:
  - "**Big-O** describes how the work grows as the input grows. It ignores constants and small terms."
  - "Common growth rates, best to worst: `1`, `log n`, `n`, `n log n`, `n²`, `2ⁿ`."
  - "You can often **buy time with memory**, by remembering something instead of working it out again."
reasoning:
  - kind: fast
    prompt: "For each of 50,000 orders, code checks `if order.customer_id in blocked_ids`, where `blocked_ids` is a **list** of 20,000 ids. It takes minutes. What is the best fix?"
    choices:
      - text: "Run it on a faster machine."
        why: "Twice as fast still leaves up to a billion comparisons."
      - text: "Turn `blocked_ids` into a set."
        correct: true
        why: "Checking a list scans it: up to 50,000 × 20,000 = 1 billion steps. A set checks in about one step, so 50,000 in total."
      - text: "Sort the orders first."
        why: "Sorting the orders doesn't make the search through the blocked list any shorter."
    takeaway: "Look for the loop hiding inside your loop."
video:
  why:
    - show: "Shaking hands at a party"
      say: "Ten people walk into a party, and everybody shakes hands with everybody. Forty five handshakes. That's fine. Now it's a wedding, with a thousand guests. Guess how many. Nearly half a million. The party's a hundred times bigger, and the work is ten thousand times bigger."
    - show: "That's why your code was fine yesterday"
      say: "And that's the reason a program that felt instant with test data falls over with real data. Nothing broke. The work just grew faster than the crowd. We want to be able to see that coming."
  how:
    - show: "Don't time it, count it"
      say: "We don't use a stopwatch, because my laptop isn't your laptop. We count steps instead. And we only ask one thing. If I double the data, what happens to the work?"
      points: ["Look at each item once: doubles", "Every item against every item: four times", "Halve it each time: one extra step"]
    - show: "A small family of shapes"
      say: "There are only a handful of shapes. Halving each time, like finding a word in a dictionary. Once through everything. Sorting, which is only slightly worse than that. And every pair, which is the party. After that, it gets frightening."
      points: ["n = 1,000,000", "log n: 20 steps", "n: 1 million", "n log n: 20 million", "n²: 1 trillion"]
    - show: "How to spot it"
      say: "To spot it in code, look at the loops. One loop over the data, that's once through. A loop inside a loop, that's the handshake party. And watch out for hidden ones. Asking, is this in the list, is a loop as well. It's just hiding inside one small word."
      code: |
        for a in people:          # n
            if a in seen_list:    # hidden n → n² in total
    - show: "Pay with memory"
      say: "And here's the trade you'll make again and again. Remember more, and work less. Write down who you've already met, and you don't need to search for them. It costs you a notebook. It saves you half a million handshakes."
  recap:
    - show: "Big-O isn't everything"
      say: "Don't become obsessed with it. For twenty items, anything's fast, and the simple version is easier to read. It only matters when the crowd turns up."
    - show: "Ask the doubling question"
      say: "So for whatever you wrote today, ask, what if there's ten times as much? If the answer scares you, now you know where to look."
---
## Why

Hardware changes, languages change, but the shape of the growth doesn't. Knowing it lets you predict whether code that is fine for 1,000 rows will survive 10 million, before you ship it.

## What

**Big-O notation** keeps the term that dominates as `n` grows, and drops constants. `3n² + 50n + 7` is `O(n²)`.

| Growth | Name | Example | n = 1,000 | n = 1,000,000 |
|---|---|---|---|---|
| `O(1)` | Constant | Look up by key | 1 | 1 |
| `O(log n)` | Logarithmic | Binary search | 10 | 20 |
| `O(n)` | Linear | Scan a list | 1,000 | 1,000,000 |
| `O(n log n)` | | Good sorting | 10,000 | 20,000,000 |
| `O(n²)` | Quadratic | Every pair | 1,000,000 | 10¹² |
| `O(2ⁿ)` | Exponential | Every subset | hopeless | hopeless |

At about 100 million simple steps a second, `n²` for a million items takes nearly three hours.

## How

Rules of thumb:

- Steps one after another: **add**, then keep the biggest.
- A loop inside a loop: **multiply**.
- Halving the problem each time: `log n`.

**Trading memory for time.** Does a list contain a duplicate?

```python
# O(n²) time, O(1) extra memory
for i in range(len(xs)):
    for j in range(i + 1, len(xs)):
        if xs[i] == xs[j]: return True

# O(n) time, O(n) extra memory
seen = set()
for x in xs:
    if x in seen: return True
    seen.add(x)
```

Say which case you mean: best, average or worst. And count memory the same way as time.

## Gotcha

Constants are ignored on paper, not in real life. For small inputs an `O(n²)` method with tiny steps can beat an `O(n log n)` one, which is why real sorting libraries switch to insertion sort for short pieces.
