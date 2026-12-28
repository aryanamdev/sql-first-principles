---
title: "Hashing: finding things in one step"
module: 2
minutes: 10
keyidea:
  - "A **hash function** turns a key into a position, so finding it takes about one step however much data there is."
  - "**Collisions** are normal. Good spreading and resizing keep them few. The worst case is still `O(n)`."
  - "A **set** answers \"have I seen this?\", a **map** answers \"how many?\" or \"where?\". Together they replace many nested loops."
code:
  - title: "two numbers that make the sum"
    prompt: |
      Write `two_sum(xs, target)`. It returns the positions of two numbers that add up to `target`, as a tuple with the smaller position first, or `None`. Go through the list only once.
    starter: |
      def two_sum(xs, target):
          return None

      print(two_sum([4, 9, 2, 7], 11))
    solution: |
      def two_sum(xs, target):
          seen = {}
          for i, x in enumerate(xs):
              if target - x in seen:
                  return seen[target - x], i
              seen[x] = i
          return None

      print(two_sum([4, 9, 2, 7], 11))
    tests: |
      assert two_sum([4, 9, 2, 7], 11) == (1, 2), "9 + 2 = 11, at positions 1 and 2. 4 + 7 also works, but is found later."
      assert two_sum([3, 3], 6) == (0, 1), "Two equal numbers at different positions are fine."
      assert two_sum([5, 1], 10) is None, "Don't use the same 5 twice."
      assert two_sum([], 1) is None, "An empty list has no pair."
    hints:
      - "For each number, ask: have I already seen the partner it needs, `target - x`?"
      - "Store value → position in a dict. Look first, store afterwards."
reasoning:
  - kind: concept
    prompt: "A teammate says: \"Hash maps are O(1), so let's use one to show users their transactions between two dates.\" What do you say?"
    choices:
      - text: "Good idea, O(1) is always best."
        why: "O(1) is for finding one exact key. A date range is a different question."
      - text: "A hash map scatters keys, so it can't answer ranges without checking everything. Use something sorted, like a sorted array or a tree index."
        correct: true
        why: "Hashing destroys order on purpose. Ranges and \"nearest\" questions need order."
      - text: "Make one key for each possible range."
        why: "There are far too many ranges."
    takeaway: "Hash when you'll ask for an exact match. Sort when you'll ask for a range."
video:
  why:
    - show: "Which drawer?"
      say: "You've got a cabinet with a hundred drawers, and thousands of keys to put away. You could keep them in order. Or you could use a silly little rule. Take the number on the key, and use the last two digits. Key four thousand and seventeen? Drawer seventeen. Always."
    - show: "You never search"
      say: "And when somebody wants that key back, you don't search. You use the same rule, and walk straight to drawer seventeen. A thousand keys or ten million, it's the same walk. That's hashing. It's one of the best ideas in computing."
  how:
    - show: "Turning a name into a number"
      say: "But what if the key's a name? Then we need a rule that turns a name into a number. It's called a hash function. It must always give the same answer for the same name, and it should scatter similar names far apart."
      points: ["Same key, same number, always", "Similar keys, far apart", "Number → which drawer"]
    - show: "Two keys, one drawer"
      say: "Sooner or later, two keys land in the same drawer. That's a collision, and it's completely normal. You just keep both in there, and check the labels. With two or three in a drawer, that's nothing."
      points: ["Keep a few per drawer", "Check the label", "Too full? Get a bigger cabinet"]
    - show: "Keep it roomy"
      say: "If the drawers start to fill up, get a bigger cabinet, and put everything away again. The computer does that for you. So on average, it stays at about one step."
    - show: "Have I seen this before?"
      say: "Now the fun part. Here's a question that appears everywhere. Which name comes up twice in this list? The slow way compares everybody with everybody. With a set, you walk through once. Seen you? No. Seen you? No. Seen you? Yes. Done."
      code: |
        seen = set()
        for name in names:
            if name in seen: return name
            seen.add(name)
    - show: "How many of each?"
      say: "And with a map, you can count. For each word, find its drawer, and add one. That's group by, isn't it? In fact, it's often how your database really does it."
  recap:
    - show: "When you see a loop in a loop"
      say: "So here's your reflex. When you see a loop inside a loop, and the inner one's looking for something, stop. Could I just remember it? Nine times out of ten, a hash map makes it vanish."
    - show: "What it can't do"
      say: "Just don't ask it for things in order. The drawers are scattered on purpose. If you need smallest to largest, that's a job for a tree, and that's next."
---
## Why

Searching a list takes longer as it grows. Hashing makes the time nearly independent of the size, which is why dictionaries, caches, indexes and duplicate checks are all built on it.

```guess
q: "A hash map with 10 million entries: roughly how many steps does it take to find one key?"
options:
  - "About 1"
  - "About 24"
  - "10 million"
answer: 0
why: "The key itself tells you the place. 24 would be the number for binary search in a sorted list."
```

## What

```
key "Priya"  →  hash()  →  8213746  →  8213746 % 8  →  bucket 2
```

- **Hash function:** the same key always gives the same number, and different keys spread evenly.
- **Bucket:** a slot in an array.
- **Collision:** two keys in one bucket. Either keep a short list there (**chaining**) or try the next free slot (**open addressing**).
- **Load factor:** items ÷ buckets. When it passes a limit (often around 0.7), the table grows and everything is placed again.

| Operation | Average | Worst case |
|---|---|---|
| Find, add, remove | `O(1)` | `O(n)`, if everything collides |
| Smallest, sorted order, range | Not supported well | |

## How

**Two numbers that add up to a target,** in an unsorted list:

```python
def two_sum(xs, target):
    seen = {}                      # value → position
    for i, x in enumerate(xs):
        if target - x in seen:
            return seen[target - x], i
        seen[x] = i
```

For each number, ask "have I already met the partner I need?". One pass, `O(n)`.

**Counting and grouping:**

```python
from collections import Counter, defaultdict
Counter("banana").most_common(1)        # [('a', 3)]

groups = defaultdict(list)              # anagrams together
for w in words:
    groups["".join(sorted(w))].append(w)
```

The trick in many problems is choosing the **key**: things that should be grouped must produce the same one.

## Gotcha

A key must not change while it's in the table. If it did, its hash would point to another drawer and you could never find it again. That's why Python lets you use a tuple as a key, but not a list.
