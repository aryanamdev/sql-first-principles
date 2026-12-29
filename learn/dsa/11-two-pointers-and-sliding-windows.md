---
title: "Two pointers and sliding windows"
module: 1
minutes: 11
keyidea:
  - "Two pointers work if moving one of them lets you **rule something out for good**."
  - "A window grows at the right, and shrinks at the left **until it's valid again**."
  - "Both positions only move forward, so it's `O(n)`, although it looks like two loops."
code:
  - title: "the longest and the shortest"
    prompt: |
      Write

      - `longest_unique(text)`: the length of the longest stretch in which no character appears twice.
      - `shortest_at_least(xs, goal)`: the length of the shortest stretch with a sum of at least `goal`, or 0 if there isn't one. All numbers are positive.
    starter: |
      def longest_unique(text):
          return 0

      def shortest_at_least(xs, goal):
          return 0

      print(longest_unique("abcabcbb"), shortest_at_least([2, 3, 1, 2, 4, 3], 7))
    solution: |
      def longest_unique(text):
          inside, left, best = set(), 0, 0
          for right, ch in enumerate(text):
              while ch in inside:
                  inside.remove(text[left])
                  left += 1
              inside.add(ch)
              best = max(best, right - left + 1)
          return best

      def shortest_at_least(xs, goal):
          total, left, best = 0, 0, 0
          for right, x in enumerate(xs):
              total += x
              while total >= goal:
                  length = right - left + 1
                  best = min(best, length) if best else length
                  total -= xs[left]
                  left += 1
          return best

      print(longest_unique("abcabcbb"), shortest_at_least([2, 3, 1, 2, 4, 3], 7))
    tests: |
      for text, want in [("abcabcbb", 3), ("bbbb", 1), ("", 0), ("abba", 2), ("pwwkew", 3), ("abcdef", 6), ("dvdf", 3)]:
          assert longest_unique(text) == want, f"For '{text}', expected {want} but got {longest_unique(text)}."
      for xs, goal, want in [([2, 3, 1, 2, 4, 3], 7, 2), ([1, 1, 1], 5, 0), ([5], 5, 1), ([1, 2, 3, 4], 10, 4), ([1, 10, 1], 10, 1), ([], 3, 0)]:
          assert shortest_at_least(xs, goal) == want, f"For {xs} and at least {goal}, expected {want} but got {shortest_at_least(xs, goal)}."
      import time
      t = time.perf_counter()
      shortest_at_least([1] * 9_000, 4_500); longest_unique("".join(chr(200 + i % 4000) for i in range(9_000)))
      assert time.perf_counter() - t < 1.5, "Correct, but too slow for 9,000 items. Neither end may ever go backwards."
    hints:
      - "For `longest_unique`, remember in a set what's inside the window."
      - "If the new character is already there, remove from the left until it's gone."
      - "For the shortest one, note the length inside the `while`, before you remove anything."
reasoning:
  - kind: tool
    prompt: "You're looking for the longest period in which the server had at most 3 errors. The list has one entry per minute. Which method?"
    choices:
      - text: "Sort by the number of errors."
        why: "Then the order in time is lost, and that's what it's about."
      - text: "A window: take in minutes on the right, drop them on the left as soon as there are more than 3 errors."
        correct: true
        why: "Removing can only lower the number of errors, so the method fits."
      - text: "Check every start and every end."
        why: "Correct, but with a year of minutes that's over 100 billion stretches."
    takeaway: "Grow at the front, shrink at the back, never go backwards."
video:
  why:
    - show: "The caterpillar"
      say: "Have you ever watched a caterpillar? The front end stretches forward. Then the back end follows. Front, back, front, back. It never goes backwards. And that's how you can get through a long list, without ever looking at anything twice."
  how:
    - show: "The front stretches"
      say: "Take a word, and look for the longest piece in which no letter appears twice. The front end stretches forward, one letter at a time. New letter? Great, we've got longer. Then comes a letter that we've already got. Stop. That's not allowed."
    - show: "The back catches up"
      say: "Now the back end moves up. It drops letters until the double one's gone. Then we're fine again, and the front goes on. And all along, somebody's noting, what was the longest that we've ever been?"
      points: ["Front: take one in", "Not valid? Back: let go", "Valid: note the length"]
    - show: "Why's it so fast?"
      say: "It looks like a loop inside a loop. But count properly. The front end goes through the word once. And the back end goes through it once. Together, twice the length, at most. It doesn't matter how wildly it wriggles."
      points: ["Front: n steps", "Back: at most n steps", "Together: 2n, not n²"]
    - show: "Two people walking towards each other"
      say: "And there's a sister trick. In a sorted list, one starts at the left, one at the right. Is the sum too small? The left one steps forward. Too big? The right one steps back. With each step, somebody drops out for good. They meet in the middle, and you're done."
  recap:
    - show: "Listen for the words"
      say: "So listen for the words. The longest stretch. The shortest piece that contains. Neighbouring days. When something's next to each other, think of the caterpillar."
---
## Why

Many questions are about stretches: the longest time without a failure, the best 7 days, the shortest section that contains everything. Checking every stretch takes `n²` steps. A window that moves needs only `n`.

```guess
q: "In which case does the \"shrink when it's too large\" window for a sum **not** work?"
options:
  - "With large numbers"
  - "With negative numbers"
  - "With an odd number of items"
answer: 1
why: "The method relies on this: adding an item makes the sum larger, and removing one makes it smaller. With negative numbers that isn't true. Then prefix sums help."
```

## What

```python
left = 0
for right, x in enumerate(xs):
    take_in(x)
    while not valid():
        let_go(xs[left])
        left += 1
    best = max(best, right - left + 1)
```

| Kind | Example |
|---|---|
| Fixed width | Best total of 7 days in a row |
| Longest valid one | Longest piece without repeats |
| Shortest valid one | Shortest section with a sum of at least 100 |
| From both ends | Pair with a given sum in a sorted list |
| Read and write | Remove duplicates in place |

For the **shortest** one, you note the length **inside** the `while`, as long as the window is still valid.

## How

1. What makes a window valid? Write it down as a sentence.
2. What do I have to remember to check that in one step? A sum, a set, a dict with counts.
3. Does removing on the left always move towards "valid"? If not, it's the wrong method.
4. Test with: empty, a single item, everything equal, nothing valid.

## Gotcha

Off by one is the classic here. From `left` to `right`, both included, it's `right - left + 1` items. Decide once whether the right end belongs to it, and write it as a comment.
