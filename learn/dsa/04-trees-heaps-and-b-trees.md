---
title: "Trees, heaps and B-trees"
module: 3
minutes: 11
keyidea:
  - "A **binary search tree** keeps data sorted while allowing quick inserts: `O(log n)` if it stays balanced."
  - "A **heap** only promises the smallest (or largest) on top. That is all you need for priorities and top-k."
  - "A **B-tree** is wide and shallow, so a database needs only a few disk reads to find one row among billions."
code:
  - title: "the best k"
    prompt: |
      Write `top_k(numbers, k)` with a heap that never holds more than `k` items. Return them from largest to smallest.
    starter: |
      import heapq

      def top_k(numbers, k):
          return sorted(numbers, reverse=True)[:k]     # works, but sorts everything

      print(top_k([5, 1, 9, 3, 7, 8], 3))
    solution: |
      import heapq

      def top_k(numbers, k):
          heap = []
          for x in numbers:
              if len(heap) < k:
                  heapq.heappush(heap, x)
              elif heap and x > heap[0]:
                  heapq.heapreplace(heap, x)
          return sorted(heap, reverse=True)

      print(top_k([5, 1, 9, 3, 7, 8], 3))
    tests: |
      import builtins
      assert top_k([5, 1, 9, 3, 7, 8], 3) == [9, 8, 7], "The three largest are 9, 8 and 7."
      assert top_k([1, 2], 5) == [2, 1], "If there are fewer than k numbers, return all of them."
      assert top_k([4, 4, 1], 2) == [4, 4], "Equal numbers both count."
      sizes = []
      def watching(xs, *a, **k):
          xs = list(xs); sizes.append(len(xs)); return builtins.sorted(xs, *a, **k)
      top_k.__globals__["sorted"] = watching
      top_k(range(1000), 3)
      del top_k.__globals__["sorted"]
      assert not sizes or max(sizes) <= 3, "Right answer, but you sorted all 1,000 numbers. Keep a heap of k and sort only that at the end."
    hints:
      - "`heapq.heappush(heap, x)` until the heap has `k` items."
      - "`heap[0]` is the smallest of your best. If `x` is larger, use `heapq.heapreplace(heap, x)`."
reasoning:
  - kind: tool
    prompt: "A server receives 5 million scores a day and must show the top 100 at any moment. What is the best approach?"
    choices:
      - text: "Store everything and sort it on every request."
        why: "Sorting 5 million items for every page view does the same work again and again."
      - text: "Keep a min-heap of 100. Each new score is compared with the smallest of the 100."
        correct: true
        why: "Most scores are rejected after one comparison. Memory stays at 100 items."
      - text: "Use a hash map from score to player."
        why: "It has no order, so finding the top 100 means looking at everything."
    takeaway: "If you only need the best few, don't sort the rest."
video:
  why:
    - show: "Higher or lower?"
      say: "Let's play the guessing game again. A number between one and a thousand. You say five hundred, I say lower. You say two fifty, I say higher. Ten guesses, and you've got me. Now imagine we built that game into the data itself."
  how:
    - show: "Smaller left, bigger right"
      say: "That's a search tree. Each box has a value, and two arrows. Smaller things go left, bigger things go right. To find something, you start at the top and just answer the question at each box. Each answer throws away half of what's left."
      points: ["Smaller: go left", "Bigger: go right", "Each step drops half", "A million items: about 20 steps"]
    - show: "When the tree becomes a stick"
      say: "But there's a catch. Add the numbers in order. One, two, three, four. Everyone goes right. And right again. You haven't got a tree any more. You've got a stick. So real ones quietly rearrange themselves, to stay bushy. We call that balanced."
    - show: "The hospital waiting room"
      say: "Now a different job. In an emergency room, they don't treat people in the order they came. They treat the most urgent first. And they don't need everyone in perfect order. They just need to know, who's next? That's a heap."
      points: ["Look at the most urgent: instant", "Add someone: log n", "Take the next one: log n"]
    - show: "The top ten of a million"
      say: "Here's where that's wonderful. You want the ten largest from ten million. Do you sort all ten million? No. Keep a small heap of ten. For each new number, ask, does it beat the smallest one in my ten? If it does, swap them. You never hold more than ten."
    - show: "Why databases like short, fat trees"
      say: "And finally, the one that runs the world. A disk is slow. Each step down the tree could be a trip to the disk. So databases use a very fat tree. Instead of two arrows per box, there are hundreds. Three or four steps, and you've found one row in a billion."
      points: ["2 arrows per box: 30 steps for a billion", "500 arrows per box: 4 steps"]
  recap:
    - show: "That's your index"
      say: "When you wrote create index in SQL, that's what it built. A B-tree. So now you know why it's fast, and why it can do ranges. Everything's in order."
    - show: "Pick by the question"
      say: "So, one exact thing? Hash. Things in order, or between two values? Tree. Always the most urgent one next? Heap."
---
## Why

Sorted arrays are quick to search and slow to change. Hash maps are quick to change and have no order. Trees give you both: sorted data that is cheap to update.

```guess
q: "You want the 10 largest of 10 million numbers. How many must you keep in memory at once?"
options:
  - "All 10 million"
  - "10"
  - "5 million"
answer: 1
why: "Keep the best ten so far. A new number only has to beat the smallest of them. A heap gives you that one instantly."
```

## What

**Binary search tree (BST):** left subtree smaller, right subtree larger. Search, insert and delete follow one path down, so they cost the height of the tree.

- Balanced: height is about `log₂ n`, 20 levels for a million items.
- Built from sorted input without balancing: height `n`, no better than a list.
- **Red-black** and **AVL** trees rearrange themselves to stay balanced.

**Heap:** a tree where each parent is smaller than its children (a min-heap), stored in a plain array. The children of position `i` are at `2i + 1` and `2i + 2`. It is **not** fully sorted.

**B-tree:** each node holds many sorted keys and has many children. Nodes match the size of a disk page (8 KB in Postgres).

| Need | Use |
|---|---|
| Exact key | Hash map |
| Ranges, sorted order | Balanced tree or B-tree |
| Always the smallest next | Heap |

## How

**Top k with a heap,** `O(n log k)` time and `O(k)` memory:

```python
import heapq

def top_k(numbers, k):
    heap = []
    for x in numbers:
        if len(heap) < k:
            heapq.heappush(heap, x)
        elif x > heap[0]:            # beats the smallest of the best k
            heapq.heapreplace(heap, x)
    return sorted(heap, reverse=True)
```

It works on a stream too: you never need all the numbers at once.

**Why B-trees are shallow:** with 500 children per node, 4 levels reach 500⁴, over 60 billion entries. The top levels stay in memory, so a lookup often needs one or two disk reads.

## Gotcha

For the **largest** k you keep a **min**-heap, which feels backwards. You want quick access to the weakest of your current best, because that's the one a newcomer has to beat.
