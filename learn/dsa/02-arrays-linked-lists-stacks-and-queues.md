---
title: "Arrays, linked lists, stacks and queues"
module: 1
minutes: 11
keyidea:
  - "An **array** sits in one block of memory: instant access by position, slow to insert in the middle."
  - "A **linked list** is a treasure hunt: easy to insert where you stand, slow to reach a position."
  - "**Stack**: last in, first out. **Queue**: first in, first out. **Two pointers** and **sliding windows** avoid rework."
code:
  - title: "are the brackets balanced?"
    prompt: |
      Write `balanced(text)`. It returns `True` if every `(`, `[` and `{` is closed by the right partner in the right order. Ignore all other characters. Use a stack.
    starter: |
      def balanced(text):
          return text.count("(") == text.count(")")

      print(balanced("(a[b]{c})"), balanced("(]"), balanced(")("))
    solution: |
      def balanced(text):
          partner = {")": "(", "]": "[", "}": "{"}
          stack = []
          for ch in text:
              if ch in "([{":
                  stack.append(ch)
              elif ch in partner:
                  if not stack or stack.pop() != partner[ch]:
                      return False
          return not stack

      print(balanced("(a[b]{c})"), balanced("(]"), balanced(")("))
    tests: |
      assert balanced("(a[b]{c})") is True, "(a[b]{c}) is balanced."
      assert balanced("(]") is False, "( can't be closed by ]."
      assert balanced(")(") is False, "A bracket can't be closed before it's opened."
      assert balanced("([)]") is False, "([)] closes in the wrong order."
      assert balanced("((") is False, "Two brackets stay open."
      assert balanced("no brackets") is True, "Text without brackets is balanced."
    hints:
      - "Put every opening bracket on the stack."
      - "For a closing one, take the top off the stack: it has to be its partner."
      - "At the end, the stack must be empty."
reasoning:
  - kind: tool
    prompt: "You need the \"undo\" feature in a text editor. Which structure fits, and why?"
    choices:
      - text: "A queue, because actions happen in order."
        why: "A queue would undo your very first action, not the last one."
      - text: "A stack: the last action is the first to be undone."
        correct: true
        why: "Push every action, pop to undo. A second stack holds the undone actions for redo."
      - text: "A sorted array, so that actions are easy to find."
        why: "You never search for an action. You only need the most recent."
    takeaway: "Ask which item you'll need next. The newest points to a stack, the oldest to a queue."
video:
  why:
    - show: "Cinema seats"
      say: "Seats in a cinema are numbered in a row. If I say seat fourteen, you walk straight there. You don't count from the beginning. But if a friend wants to squeeze in at seat five, everybody after her has to stand up and move along. That's an array. Now you know all its good and bad points."
  how:
    - show: "A row of boxes"
      say: "In memory, it's precisely that. Boxes side by side. To find box fourteen, the computer does one small sum, and it's there. That's why reading by position is instant, however long the row is."
      points: ["Get by position: instant", "Add at the end: usually instant", "Insert in the middle: everyone moves"]
    - show: "When the row is full"
      say: "And what if the row's full? It finds a bigger place, about twice the size, and moves everybody there. That's a slow day. But it happens so rarely that, on average, adding to the end costs almost nothing."
    - show: "The treasure hunt"
      say: "A linked list is different. It's a treasure hunt. Each clue tells you where the next one is. Adding a clue is easy, you just change what one of them says. But to reach the tenth clue, you've got to follow all nine before it."
      points: ["Insert where you stand: instant", "Find the tenth: follow nine clues"]
    - show: "Plates and people"
      say: "Now two ways of using them. A pile of plates. You put one on top, and take one off the top. That's a stack, and it's how the undo button works. And a line at a ticket counter. First to come, first to be served. That's a queue."
      points: ["Stack: last in, first out (undo)", "Queue: first in, first out (tickets)"]
    - show: "Two fingers on the page"
      say: "And here's a lovely trick that uses nothing extra. You've got a sorted list of prices, and you want two that add up to exactly five hundred. Put one finger on the smallest and one on the largest. Too much? Move the right finger down. Too little? Move the left finger up. One pass, and you're done."
    - show: "The train window"
      say: "And its cousin, the sliding window. What's the best run of seven days? Don't add up seven numbers from scratch each time. Look out of a train window. One new thing comes in on one side, one old thing goes out on the other. Add one, take one away."
  recap:
    - show: "Reach for the array"
      say: "If you're not sure which to use, use the array. In almost every language it's the default, and it's nearly always the right one."
    - show: "Draw the boxes"
      say: "And for any of these problems, draw the boxes on paper, and move your fingers along them. It looks childish. It's how the good ones do it."
---
## Why

Almost everything else is built from these. Choose them well and many interview problems, and many slow features, become a single pass over the data.

```guess
q: "You want the best 7-day total out of a year of sales. How many additions does the clever way need?"
options:
  - "About 2,500"
  - "About 730: one in, one out for each day"
  - "365 × 365"
answer: 1
why: "When the window moves by one day, only one value comes in and one goes out. You never need to add all seven again."
```

## What

| | Array | Linked list |
|---|---|---|
| Get item `i` | `O(1)` | `O(n)` |
| Add at the end | `O(1)` on average | `O(1)` if you keep the tail |
| Insert or remove in the middle | `O(n)`, shift the rest | `O(1)` once you're there |
| Memory | Compact, cache-friendly | Extra pointer per item |

A **dynamic array** (Python's `list`, Java's `ArrayList`) grows by copying into a larger block when it's full. Because the size grows by a factor, copies become rare and appending costs `O(1)` **amortised**.

- **Stack:** `push`, `pop` at one end. Undo, function calls, matching brackets.
- **Queue:** add at the back, take from the front. Jobs, tickets, BFS. In Python use `collections.deque`, because `list.pop(0)` shifts every item.

## How

**Two pointers:** in a sorted list, find two numbers with a given sum.

```python
def pair_with_sum(xs, target):
    i, j = 0, len(xs) - 1
    while i < j:
        s = xs[i] + xs[j]
        if s == target: return xs[i], xs[j]
        if s < target: i += 1
        else: j -= 1
```

Why is it safe to move? If the smallest plus the largest is too small, the smallest can't work with anyone, so drop it.

**Sliding window:** the best total of `k` days in a row.

```python
def best_window(xs, k):
    window = best = sum(xs[:k])
    for i in range(k, len(xs)):
        window += xs[i] - xs[i - k]
        best = max(best, window)
    return best
```

Both turn `O(n²)` or `O(n·k)` into `O(n)`.

## Gotcha

The textbook says linked lists win at inserting in the middle. In practice you first have to find the place, which is `O(n)`, and jumping around memory is slow. Arrays usually win on real hardware.
