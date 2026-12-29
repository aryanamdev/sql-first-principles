---
title: "Build it: a heap for what comes next"
module: 3
minutes: 11
keyidea:
  - "A heap promises only one thing: the **smallest is on top**. That makes it cheap."
  - "Stored in an array: children of `i` are at `2i + 1` and `2i + 2`."
  - "Add: let it **rise** from the bottom. Take: the last one goes to the top and **sinks**."
code:
  - title: "rise and sink"
    prompt: |
      Write the two halves of a heap yourself, without `heapq`.

      - `push(heap, x)`: append at the end, and let it rise.
      - `pop(heap)`: remove and return the smallest. The last one goes to the top and sinks.
    starter: |
      def push(heap, x):
          heap.append(x)

      def pop(heap):
          return heap.pop(0)

      h = []
      for x in [5, 9, 1, 6, 2, 3]: push(h, x)
      print("heap:", h)
      print("in order:", [pop(h) for _ in range(6)])
    solution: |
      def push(heap, x):
          heap.append(x)
          i = len(heap) - 1
          while i > 0 and heap[i] < heap[(i - 1) // 2]:
              parent = (i - 1) // 2
              heap[i], heap[parent] = heap[parent], heap[i]
              i = parent

      def pop(heap):
          top, last = heap[0], heap.pop()
          if heap:
              heap[0] = last
              i = 0
              while True:
                  smallest = i
                  for child in (2 * i + 1, 2 * i + 2):
                      if child < len(heap) and heap[child] < heap[smallest]:
                          smallest = child
                  if smallest == i:
                      break
                  heap[i], heap[smallest] = heap[smallest], heap[i]
                  i = smallest
          return top

      h = []
      for x in [5, 9, 1, 6, 2, 3]: push(h, x)
      print("heap:", h)
      print("in order:", [pop(h) for _ in range(6)])
    tests: |
      import random
      random.seed(3)
      def ok(h): return all(h[(i - 1) // 2] <= h[i] for i in range(1, len(h)))
      class H(list):
          moves = 0
          def __setitem__(self, i, x): H.moves += 1; super().__setitem__(i, x)
          def insert(self, i, x): H.moves += len(self); super().insert(i, x)
          def sort(self, *a, **k): H.moves += 50 * len(self); super().sort(*a, **k)
      h, xs = H(), [random.randrange(1000) for _ in range(500)]
      for x in xs:
          push(h, x)
          assert ok(h), f"After push({x}), a parent is larger than its child. Let the new value rise."
      assert H.moves < 500 * 20, "Too many moves. Only swap along the path upwards."
      out = []
      while h:
          out.append(pop(h))
          assert ok(h), "After pop, a parent is larger than its child. Let the value at the top sink, and swap with the SMALLER child."
      assert out == sorted(xs), "Taken one after another, the values should come out in order, without losing any."
      one = [7]; assert pop(one) == 7 and one == [], "Taking the last one should leave an empty heap."
    hints:
      - "The parent of `i` is at `(i - 1) // 2`."
      - "In `pop`: remember `heap[0]`, take the last one off with `heap.pop()`, and put it at the top."
      - "When sinking, always swap with the **smaller** of the two children, or the rule breaks."
reasoning:
  - kind: tool
    prompt: "A program has to send 10,000 reminders at different times, and new ones keep arriving. How does it find the next one?"
    choices:
      - text: "Sort the list after each new reminder."
        why: "Works, but sorts everything for a single new entry."
      - text: "A min-heap by time: look at the top, sleep until then, take it out."
        correct: true
        why: "New ones cost a few swaps, and the next one is always on top."
      - text: "Check all of them every second."
        why: "10,000 comparisons a second, for nothing."
    takeaway: "Only ever ask who's next, and you don't need to sort the rest."
video:
  why:
    - show: "Triage"
      say: "In the emergency room, nobody needs a perfectly sorted list of all the patients. Is this sprained ankle number seventeen or eighteen? Who cares. There's just one question. Who's next? If you only ever answer that one, you can save yourself a lot of work."
  how:
    - show: "Every boss is more urgent"
      say: "Imagine it as a company. Each boss is more urgent than the two people below him. That's the only rule. Two people on the same level? Nobody knows who's more urgent, and it doesn't matter. But the one at the very top's guaranteed to be the most urgent."
      points: ["Parent ≤ both children", "Neighbours: no rule", "Top: always the smallest"]
    - show: "Rising"
      say: "Someone new comes in. He sits down at the very bottom, at the first free place. Then he compares himself with his boss. More urgent? Swap. And again. He rises until his boss is more urgent than he is. That's a few swaps, never more than there are levels."
    - show: "Sinking"
      say: "And when the top one's been called, the chair's empty. Who takes it? The very last one, of all people! He doesn't belong there, of course. So he sinks. He compares himself with both of the people below, and swaps with the more urgent one. Until it's right again."
      points: ["The last one goes to the top", "Swap with the smaller child", "Until it fits"]
    - show: "No arrows at all"
      say: "And the prettiest thing is, you don't need any arrows for it. It's a plain list. The children of number three are at seven and eight. Times two, plus one, plus two. That's the entire tree."
  recap:
    - show: "Where you'll meet it"
      say: "Now you know what's behind the priority queue. Route planners use it, operating systems use it, and so does every top ten that you've ever seen."
---
## Why

Often you don't need everything in order, but only the next most important thing again and again: tasks, routes, events. Sorting after every change would be a waste.

```guess
q: "Is `[1, 5, 2, 9, 6, 3]` a valid heap?"
options:
  - "No, 5 comes before 2"
  - "Yes, every parent is smaller than its children"
  - "Only if it's sorted"
answer: 1
why: "1 has the children 5 and 2, 5 has 9 and 6, and 2 has 3. That's all correct. A heap isn't sorted, it only has order from top to bottom."
```

## What

```
index:   0  1  2  3  4  5
value:   1  5  2  9  6  3

            1
          /   \
         5     2
        / \   /
       9   6 3
```

| Operation | Cost |
|---|---|
| Look at the smallest | `O(1)` |
| Add | `O(log n)` |
| Take the smallest | `O(log n)` |
| Turn a list into a heap | `O(n)` |
| Find any other value | `O(n)`, it isn't made for that |

## How

In Python: `heapq.heappush(h, x)`, `heapq.heappop(h)`, `heapq.heapify(xs)`.

- **Largest first:** in Python 3.14 there are `heappush_max` and `heappop_max`. In older versions, store `-x`.
- **With tasks:** store tuples `(priority, number, task)`. The running number decides ties, so that Python never has to compare the tasks themselves.
- **Changing a priority:** add the new entry and ignore the old one when it comes up.

**Merging many sorted files:** keep the first line of each in the heap. Take the smallest, and add the next one from the same file. That's how databases sort more than fits into memory (`heapq.merge`).

## Gotcha

`for x in heap` doesn't give you the values in order. Only repeated taking does. If you need everything sorted, `sorted()` is simpler and quicker.
