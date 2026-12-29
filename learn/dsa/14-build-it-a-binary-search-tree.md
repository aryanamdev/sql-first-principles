---
title: "Build it: a binary search tree"
module: 3
minutes: 11
keyidea:
  - "Left is smaller, right is larger, and that holds for the **whole subtree**, not just for the children."
  - "Walking left, node, right gives you everything **in order**."
  - "Inserted in sorted order, it turns into a stick. Real trees **rebalance** themselves."
code:
  - title: "your own search tree"
    prompt: |
      Complete three functions. An empty tree is `None`.

      - `insert(root, value)`: inserts and returns the root. A value that's already there is ignored.
      - `between(root, low, high)`: a sorted list of all values with `low ≤ value ≤ high`. Don't visit branches that can't contain anything.
      - `is_valid(root)`: `True` if it's a proper search tree, all the way down.
    starter: |
      class Node:
          visits = 0
          def __init__(self, value, left=None, right=None):
              self._value, self.left, self.right = value, left, right
          @property
          def value(self): Node.visits += 1; return self._value

      def insert(root, value):
          return root

      def between(root, low, high):
          return []

      def is_valid(root):
          return True

      root = None
      for v in [50, 30, 70, 20, 40, 60]: root = insert(root, v)
      print(between(root, 35, 65))
      print(is_valid(Node(50, Node(30, None, Node(99)))))      # 99 is on the left of 50!
    solution: |
      class Node:
          visits = 0
          def __init__(self, value, left=None, right=None):
              self._value, self.left, self.right = value, left, right
          @property
          def value(self): Node.visits += 1; return self._value

      def insert(root, value):
          if root is None:
              return Node(value)
          v = root.value
          if value < v:
              root.left = insert(root.left, value)
          elif value > v:
              root.right = insert(root.right, value)
          return root

      def between(root, low, high):
          if root is None:
              return []
          v, out = root.value, []
          if low < v:
              out += between(root.left, low, high)
          if low <= v <= high:
              out.append(v)
          if v < high:
              out += between(root.right, low, high)
          return out

      def is_valid(root, low=float("-inf"), high=float("inf")):
          if root is None:
              return True
          v = root.value
          return low < v < high and is_valid(root.left, low, v) and is_valid(root.right, v, high)

      root = None
      for v in [50, 30, 70, 20, 40, 60]: root = insert(root, v)
      print(between(root, 35, 65))
      print(is_valid(Node(50, Node(30, None, Node(99)))))      # 99 is on the left of 50!
    tests: |
      import random
      root = None
      for v in [50, 30, 70, 20, 40, 60, 40]: root = insert(root, v)
      assert root is not None and between(root, 0, 100) == [20, 30, 40, 50, 60, 70], "All values between 0 and 100 should come back in order, and 40 only once."
      assert root.value == 50 and root.left.right.value == 40, "50 stays the root, and 40 belongs to the right of 30."
      assert between(root, 35, 65) == [40, 50, 60] and between(root, 40, 40) == [40], "The borders count, too."
      assert between(None, 1, 2) == [], "An empty tree has nothing."
      random.seed(1); xs = list(range(2000)); random.shuffle(xs); big = None
      for x in xs: big = insert(big, x)
      Node.visits = 0; r = between(big, 1000, 1009)
      assert r == list(range(1000, 1010)), "Ten values from 1000 to 1009 were expected."
      assert Node.visits < 400, f"Right, but it looked at nodes {Node.visits:,} times for 10 hits. Only go left if low < value, and only right if value < high."
      assert is_valid(root) and is_valid(None), "A tree built with insert is valid, and so is an empty one."
      assert not is_valid(Node(50, Node(30, None, Node(99)))), "99 is in the left branch of 50. Pass a permitted range down."
      assert not is_valid(Node(5, None, Node(7, Node(4)))), "4 is in the right branch of 5."
    hints:
      - "`insert` can call itself: `root.left = insert(root.left, value)`."
      - "In `between`, only go left if `low < value`, and only right if `value < high`."
      - "`is_valid` gets two extra parameters with a default: the lower and the upper limit."
reasoning:
  - kind: tool
    prompt: "You need: \"Which appointment comes next after 14:35?\" New ones are being added all the time. Which structure?"
    choices:
      - text: "A hash map with the time as the key."
        why: "It finds exactly 14:35, but not \"the next one after\"."
      - text: "A sorted structure: a balanced tree, or a database index on the time."
        correct: true
        why: "One walk down leads to the first larger value, and inserting stays quick."
      - text: "An unsorted list."
        why: "Then each question looks at all the appointments."
    takeaway: "Left smaller, right larger, for the whole branch."
video:
  why:
    - show: "Twenty questions"
      say: "You know the game. I'm thinking of an animal. Is it larger than a dog? Yes. Larger than a horse? No. With twenty good questions, you can find one thing out of a million. A search tree's this game, frozen into data. In each box there's a question."
  how:
    - show: "Follow the signs"
      say: "The value in the box is a signpost. You're looking for forty? Here it says fifty. So to the left. Here it says thirty. To the right. Here's forty. Three steps. And if there's nothing where you end up, then it isn't in there. And that empty spot's precisely where it would belong."
      points: ["Looking for 40", "50 → left", "30 → right", "40 found"]
    - show: "Putting something in"
      say: "So inserting's the same as searching. You walk to the empty spot, and hang it there. No shifting, no copying."
    - show: "Read it in order"
      say: "And now watch this. Go to the left as far as you can. Say the number. Then look to the right. Then back up. If you do that at every box, then you read everything out, from the smallest to the largest. Without ever having sorted anything."
      code: |
        def in_order(node):
            if node:
                yield from in_order(node.left)
                yield node.value
                yield from in_order(node.right)
    - show: "The whole branch"
      say: "One trap, and it's a favourite in interviews. Is this a proper search tree? People check, is the left child smaller, is the right one bigger? That isn't enough. Everything on the left has to be smaller, even the great grandchildren. So you pass a permitted range down with you."
      points: ["Not only the children", "The whole branch", "Pass down: from … to …"]
  recap:
    - show: "And the stick"
      say: "And if you put in one, two, three, four, in that order, then you get a stick. The professionals notice that, and quickly turn a few boxes round. How, you can look up when you need it. That it's necessary, you should know."
---
## Why

A sorted array is quick to search and slow to change. A hash map is quick to change, but has no order. A search tree can do both reasonably well, and it's the basis of the indexes in your database.

```guess
q: "1, 2, 3, …, 1,000 are inserted in this order into a simple tree without balancing. How many steps does it take to find 1,000?"
options:
  - "About 10"
  - "1,000"
  - "1"
answer: 1
why: "Each number goes to the right of the previous one. The tree is a list in disguise. Inserted in random order, it would take around 20 steps."
```

## What

```
        50
      /    \
    30      70
   /  \    /
 20   40  60
```

| Operation | Balanced | Worst case |
|---|---|---|
| Find, insert, delete | `O(log n)` | `O(n)` |
| Smallest, largest | `O(log n)` | `O(n)` |
| Everything in order | `O(n)` | `O(n)` |
| Everything between a and b | `O(log n + hits)` | `O(n)` |

**Deleting:** without children, just remove it. With one, the child moves up. With two, the smallest value from the right subtree takes its place.

## How

- **AVL trees** rebalance strictly: a little faster to read.
- **Red-black trees** rebalance loosely: fewer rotations. Java's `TreeMap` and C++'s `std::map` use them.
- Python has none built in. `bisect` on a sorted list is often enough, or the package `sortedcontainers`.

**When a tree instead of a hash map?** When you need "the next larger one", "everything between", or "in order".

## Gotcha

Recursion on an unbalanced tree can go very deep. Python stops at around 1,000 levels with a `RecursionError`. For trees that may become sticks, use a loop.
