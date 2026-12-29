---
title: "Greedy: when the obvious choice is right"
module: 5
minutes: 11
keyidea:
  - "Greedy takes what looks best **now** and never goes back. It's quick, and often wrong."
  - "It's right if you can show that **swapping** any other choice for yours never makes it worse."
  - "Usually the trick is in **what you sort by**."
code:
  - title: "one room and many rooms"
    prompt: |
      Meetings are tuples `(start, end)`. One that ends at 12 doesn't collide with one that starts at 12. Write

      - `one_room(meetings)`: the greatest number that fit into one room.
      - `rooms_needed(meetings)`: the smallest number of rooms with which all of them can take place.
    starter: |
      import heapq

      def one_room(meetings):
          count, free_from = 0, 0
          for start, end in sorted(meetings, key=lambda m: m[1] - m[0]):    # shortest first
              if start >= free_from:
                  count, free_from = count + 1, end
          return count

      def rooms_needed(meetings):
          return 0

      today = [(9, 12), (11, 13), (12, 15), (8, 18), (15, 16)]
      print("one room:", one_room(today), " rooms for all:", rooms_needed(today))
    solution: |
      import heapq

      def one_room(meetings):
          count, free_from = 0, float("-inf")
          for start, end in sorted(meetings, key=lambda m: m[1]):
              if start >= free_from:
                  count, free_from = count + 1, end
          return count

      def rooms_needed(meetings):
          ends = []                        # when each room is free again
          for start, end in sorted(meetings):
              if ends and ends[0] <= start:
                  heapq.heapreplace(ends, end)
              else:
                  heapq.heappush(ends, end)
          return len(ends)

      today = [(9, 12), (11, 13), (12, 15), (8, 18), (15, 16)]
      print("one room:", one_room(today), " rooms for all:", rooms_needed(today))
    tests: |
      from itertools import combinations
      import random
      def best(ms):
          fits = lambda s: all(a[1] <= b[0] for a, b in zip(sorted(s), sorted(s)[1:]))
          return max(k for k in range(len(ms) + 1) if any(fits(s) for s in combinations(ms, k)))
      assert one_room(today) == 3, "9–12, 12–15 and 15–16 fit: 3. Sort by the end."
      assert one_room([]) == 0 and rooms_needed([]) == 0, "Without meetings: 0 and 0."
      random.seed(8)
      for _ in range(60):
          ms = [(s := random.randrange(12), s + random.randrange(1, 6)) for _ in range(6)]
          assert one_room(ms) == best(ms), f"For {ms}, {best(ms)} meetings fit, but you found {one_room(ms)}."
          need = max(sum(s <= t < e for s, e in ms) for t in range(20))
          assert rooms_needed(ms) == need, f"For {ms}, {need} rooms are needed, but you got {rooms_needed(ms)}."
      assert rooms_needed([(9, 12), (12, 15)]) == 1, "At 12 the room is free again: one is enough."
    hints:
      - "`sorted(meetings, key=lambda m: m[1])` sorts by the end."
      - "For the rooms: sort by start, and keep the end times in a heap. `ends[0]` is the earliest."
      - "If `ends[0] <= start`, reuse this room (`heapreplace`). Otherwise add a new one (`heappush`)."
reasoning:
  - kind: better
    prompt: "A colleague's greedy method for delivery routes gives good results in 20 examples. He wants to use it. What do you suggest?"
    choices:
      - text: "20 examples are enough."
        why: "They may all be harmless. Mistakes often lie in rare combinations."
      - text: "Compare it with a program that tries every option, for thousands of small random cases."
        correct: true
        why: "If there's a counterexample, it'll usually turn up with 5 or 6 stops. If it's only slightly worse and very fast, that can be fine too, but then you know it."
      - text: "Never use greedy."
        why: "Then you'd give up a fast solution that may be good enough."
    takeaway: "Try to break the obvious rule before you trust it."
video:
  why:
    - show: "One room, many meetings"
      say: "There's one meeting room, and twelve teams want it today. How do you fit in as many as possible? Take the shortest first? Or whoever starts first? Both sound good. Both are wrong. The right rule surprises most people. Always take the one that finishes first."
  how:
    - show: "Why not the first to start?"
      say: "If you take whoever starts first, you might get the one that begins at eight, and goes on till six in the evening. A single meeting, the whole day. And if you take the shortest? It might lie right across two others. One in, two out."
      points: ["Earliest start: may block the whole day", "Shortest: may block two", "Earliest end: leaves the most room"]
    - show: "The proof with swapping"
      say: "And how do you know that the earliest end's right? You swap. Suppose that someone has a better plan. Then I take the first meeting out of his plan, and put mine in. Mine ends at least as early. So nothing after it gets disturbed. His plan's still just as good, but now it starts like mine. And so on, one after the other."
      points: ["Take someone's best plan", "Swap the first for yours", "Still fits, still as many"]
    - show: "When it goes wrong"
      say: "But don't fall in love with it. Remember the coins. One, three and four, and you need six. Greedy takes the four, and then it's stuck with two ones. Three coins. Three and three would've been enough. There's no honest swap there. The four spoils what comes after it."
  recap:
    - show: "Try to break it"
      say: "So here's the habit. When a simple rule comes to mind, spend two minutes trying to break it. Small numbers, nasty cases. If you can't, try to prove it by swapping. If you do find one, then you've saved yourself an embarrassing afternoon."
---
## Why

Greedy algorithms are short and fast. The hard part isn't the code, but knowing whether they're right. A wrong one delivers reasonable-looking results, which makes it dangerous.

```guess
q: "Meetings: 9–12, 11–13, 12–15. By the rule \"shortest first\", how many fit into one room?"
options:
  - "2"
  - "1"
  - "3"
answer: 1
why: "The shortest, 11–13, blocks both of the others. With \"earliest end first\", 9–12 and 12–15 fit."
```

## What

| Problem | Sort by | Right? |
|---|---|---|
| As many meetings as possible in one room | End | Yes |
| Smallest number of rooms | Start, plus a heap with the ends | Yes |
| Shortest total waiting time | Shortest task first | Yes |
| Merge files with the least effort | Always the two smallest (Huffman) | Yes |
| Fewest coins, any kind of coins | Largest first | **No** |
| Fill a rucksack, items can't be divided | Value per kilo | **No** |
| Fill a rucksack, items can be divided | Value per kilo | Yes |

## How

1. Formulate the rule: "always take the …".
2. **Attack it** with small, nasty examples. Compare it with a program that tries everything.
3. **Prove it by swapping:** take any best solution. Replace its first choice with yours. Is it still valid, and just as good?
4. If that fails, use dynamic programming, which looks at all of the last steps.

**Smallest number of rooms:** sort by start. Keep the end times of the rooms in use in a heap. If the earliest end is before the new start, that room is free again. Otherwise you need another.

## Gotcha

Find out what happens at the border. Does a meeting that ends at 12 collide with one that begins at 12? Usually not. Write it down in the code, because `<` and `<=` give different results here.
