---
title: "Linked lists: following the pointers"
module: 1
minutes: 11
keyidea:
  - "Every node knows only its **neighbour**. Changing the order means redirecting arrows, not moving data."
  - "Before you redirect an arrow, **remember where it pointed**."
  - "On their own they're rare today. Together with a hash map, they make an **LRU cache**."
code:
  - title: "turn it around, find the circle"
    prompt: |
      Write

      - `reverse(head)`: turns the arrows around and returns the new head. Don't create any new nodes.
      - `has_circle(head)`: `True` if you'd walk in circles for ever. Use a slow and a fast pointer, without a set.
    starter: |
      class Node:
          def __init__(self, value, next=None):
              self.value, self.next = value, next

      def show(head):
          out = []
          while head and len(out) < 10:
              out.append(head.value); head = head.next
          return out

      def reverse(head):
          return head

      def has_circle(head):
          return False

      print(show(reverse(Node("Pune", Node("Nashik", Node("Mumbai"))))))
    solution: |
      class Node:
          def __init__(self, value, next=None):
              self.value, self.next = value, next

      def show(head):
          out = []
          while head and len(out) < 10:
              out.append(head.value); head = head.next
          return out

      def reverse(head):
          previous = None
          while head:
              nxt = head.next
              head.next = previous
              previous, head = head, nxt
          return previous

      def has_circle(head):
          slow = fast = head
          while fast and fast.next:
              slow, fast = slow.next, fast.next.next
              if slow is fast:
                  return True
          return False

      print(show(reverse(Node("Pune", Node("Nashik", Node("Mumbai"))))))
    tests: |
      nodes = [Node(i) for i in range(4)]
      for a, b in zip(nodes, nodes[1:]): a.next = b
      r = reverse(nodes[0])
      assert show(r) == [3, 2, 1, 0], f"0, 1, 2, 3 should become 3, 2, 1, 0. You returned {show(r)}."
      assert r is nodes[3] and nodes[0].next is None, "Use the same nodes. The old first one becomes the last and points to None."
      assert reverse(None) is None, "An empty list stays empty."
      one = Node(1); assert reverse(one) is one, "A list with one node stays the same."
      a, b, c = Node(1), Node(2), Node(3); a.next, b.next, c.next = b, c, b
      assert has_circle(a) is True, "1 → 2 → 3 → 2 is a circle."
      s = Node(1); s.next = s
      assert has_circle(s) is True, "A node that points to itself is a circle, too."
      assert has_circle(Node(1, Node(2, Node(3)))) is False, "1 → 2 → 3 → end has no circle."
      assert has_circle(None) is False, "An empty list has no circle."
      d = [Node(7) for _ in range(5)]
      for x, y in zip(d, d[1:]): x.next = y
      assert has_circle(d[0]) is False, "Equal values aren't a circle. Compare the nodes with 'is'."
    hints:
      - "You need three names: `previous`, `head`, and one for the next node."
      - "Before `head.next = previous`, store the old `head.next`."
      - "The fast one needs `while fast and fast.next`, or it falls off the end."
reasoning:
  - kind: tool
    prompt: "You're building a cache that holds 1,000 results and drops the one that hasn't been used for the longest. What do you use?"
    choices:
      - text: "A list, with the newest at the end."
        why: "Each use has to find the entry and move it: up to 1,000 steps."
      - text: "A hash map together with a doubly linked list, or simply `OrderedDict` or `lru_cache`."
        correct: true
        why: "Finding, moving and dropping all take one step."
      - text: "A heap ordered by time."
        why: "Works, but each access changes the time, and that costs log n and a lot of extra care."
    takeaway: "Remember the next one before you turn the arrow."
video:
  why:
    - show: "A treasure hunt"
      say: "Did you ever go on a treasure hunt as a child? The first note says, look under the bench. There's the next note, go to the oak tree. You never see the whole route. You only ever know the next place. That's a linked list."
  how:
    - show: "What's easy, what isn't"
      say: "What's easy with it? Putting in another stop. You change a single note, and it's done. Nobody else has to move. And what's hard? Go to the seventh stop. You can't. You have to walk past the first six."
      points: ["Add a stop: change one note", "Seventh stop: walk past six", "Lose a note: lose the rest"]
    - show: "Don't lose the thread"
      say: "And there's one danger. If you throw a note away before you've read it, then the whole rest of the hunt's gone. Nobody knows where it was. So here's the golden rule. First remember the next place. Then change the note."
      code: |
        next_node = node.next     # remember
        node.next = previous      # turn the arrow around
        previous = node           # step forward
        node = next_node
    - show: "Turn all the arrows"
      say: "That's the famous interview question, by the way. Turn the list around. Four lines. You walk along and turn each arrow so that it points backwards. Draw it on paper, with three boxes. Then it'll stay with you for life."
    - show: "What for?"
      say: "Will you ever need it? Rarely by itself. But there's one lovely team. A hash map that finds everything at once, and a linked list that knows the order. If something's used, it moves to the front. Is there no space? The last one goes. That's how caches work all over the world."
  recap:
    - show: "Use paper"
      say: "So please do draw it. Nobody can do this in their head. The people who are good at it have simply drawn more boxes than you have."
---
## Why

Linked lists teach you to work with references, and you need that for trees and graphs, too. In practice you'll find them inside caches, queues and operating systems.

```guess
q: "You have a pointer to a node in the middle, and want to insert a new one after it. How many nodes have to be changed?"
options:
  - "All those that follow"
  - "One, plus the new one"
  - "None"
answer: 1
why: "The new node points to the old neighbour, and the current one points to the new node. In an array, everything behind it would have to shift."
```

## What

```python
class Node:
    def __init__(self, value, next=None):
        self.value, self.next = value, next

head = Node("Pune", Node("Nashik", Node("Mumbai")))
```

| | Singly linked | Doubly linked |
|---|---|---|
| Knows | The next one | The next and the previous |
| Remove a node that you're holding | You need its predecessor | `O(1)` |
| Memory for each item | 1 pointer | 2 pointers |

**An LRU cache** (least recently used) throws out what hasn't been used for the longest time:

- Hash map: key → node. Finds it in one step.
- Doubly linked list: most recently used at the front. Moving and removing take one step.

In Python, `collections.OrderedDict` is exactly this combination.

## How

Three tricks for nearly every list problem:

1. **A dummy node** in front of the head. Then the first node isn't a special case any more.
2. **Slow and fast:** one pointer moves by 1, the other by 2. When the fast one is at the end, the slow one is in the middle. If they meet again, there's a circle.
3. **Draw** the state before and after each step.

## Gotcha

In theory, inserting is faster than in an array. In reality, the nodes are scattered in memory, and the processor has to wait for each one. For small and medium amounts, an array usually wins, even though it has to shift.
