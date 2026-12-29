---
title: "Stacks and queues at work"
module: 1
minutes: 11
keyidea:
  - "**Stack:** last in, first out. For anything nested, and for \"what's still open?\""
  - "**Queue:** first in, first out. For fairness and for waves that spread."
  - "A **monotonic stack** finds the next larger value for everybody in a single pass."
code:
  - title: "the next warmer day"
    prompt: |
      Write `days_to_wait(temps)`: a list with the number of days until a warmer one for each day, or 0 if none comes. Use a stack, so that even 100,000 days are quick.
    starter: |
      def days_to_wait(temps):
          result = [0] * len(temps)
          waiting = []            # positions that are still waiting for a warmer day
          return result

      print(days_to_wait([30, 28, 27, 31, 31, 25, 33]))
    solution: |
      def days_to_wait(temps):
          result = [0] * len(temps)
          waiting = []            # positions that are still waiting for a warmer day
          for today, t in enumerate(temps):
              while waiting and temps[waiting[-1]] < t:
                  day = waiting.pop()
                  result[day] = today - day
              waiting.append(today)
          return result

      print(days_to_wait([30, 28, 27, 31, 31, 25, 33]))
    tests: |
      assert days_to_wait([30, 28, 27, 31]) == [3, 2, 1, 0], "For 30, 28, 27, 31 expected 3, 2, 1, 0."
      assert days_to_wait([30, 28, 27, 31, 31, 25, 33]) == [3, 2, 1, 3, 2, 1, 0], "Equally warm isn't warmer: the first 31 waits for the 33."
      assert days_to_wait([30, 29, 28]) == [0, 0, 0], "If it only gets colder, everyone waits in vain: 0."
      assert days_to_wait([]) == [], "No days, empty list."
      import time
      t = time.perf_counter()
      days_to_wait(list(range(8_000, 0, -1)))
      assert time.perf_counter() - t < 1, "Correct, but too slow when it gets colder for a long time. Each day should go onto the stack once and come off at most once."
    hints:
      - "Put **positions** on the stack, not temperatures. Then you can work out the distance."
      - "For each new day: as long as the top of the stack is colder, take it off and note the distance."
      - "Then put today on the stack."
reasoning:
  - kind: tool
    prompt: "A web shop processes orders one after another in the background. Which structure fits, and why?"
    choices:
      - text: "A stack, because the newest order is the most important."
        why: "Then the first customer might wait for ever on a busy day."
      - text: "A queue with a maximum size and an alarm when it gets long."
        correct: true
        why: "First come, first served. And the limit tells you in time that you need more workers."
      - text: "A set."
        why: "It doesn't know any order."
    takeaway: "Still open? Stack. Whose turn is it? Queue."
video:
  why:
    - show: "Plates and people"
      say: "In the kitchen, there's a pile of plates. You take the top one, the one that was washed last. That's a stack. In front of the kitchen, there's a queue of people. The first one gets their food first. If you mix those two up, then somebody's going to be very hungry, and very angry."
  how:
    - show: "What's still open?"
      say: "When do you need a pile? Whenever something's been started, and isn't finished yet. You're reading a book, the phone rings. During the call, someone's at the door. You go back in reverse. First the door, then the phone, then the book."
      points: ["Undo in a text editor", "Back button", "Functions calling functions"]
    - show: "Who's next?"
      say: "And a queue's for when it's about fairness. Print jobs, messages, customers. In Python, don't use a list for that, please. Taking something from the front makes everybody shuffle forward. There's a deque for it. It's open at both ends."
      code: |
        from collections import deque
        q = deque(); q.append("a"); q.popleft()
    - show: "Who's taller than me?"
      say: "Now something clever. People are standing in a row, and each one asks, who's the next person behind me that's taller? You could let each one look along the row. Or you walk along once, and keep a pile of those who are still waiting for an answer. Then a tall person comes. And everyone smaller on the pile says, ah, there you are! And leaves."
      points: ["Pile: still waiting for an answer", "New one's taller: solves the smaller ones", "Each goes on once and off once"]
  recap:
    - show: "When you see \"the next larger\""
      say: "So when a problem says, the next warmer day, the next higher price, the nearest smaller one, then think of that pile. It looks like magic, and it's really just people waiting."
---
## Why

Both structures can do less than a list, and that's their strength. The restriction makes clear in which order things happen, and many problems solve themselves with it.

```guess
q: "Temperatures: 30, 28, 27, 31. How many days must each one wait for a warmer day?"
options:
  - "1, 1, 1, 0"
  - "3, 2, 1, 0"
  - "0, 0, 0, 0"
answer: 1
why: "The 31 is warmer than all three before it. For the 30 that's 3 days later, for the 28 two and for the 27 one. The last one never gets an answer: 0."
```

## What

| | Stack | Queue |
|---|---|---|
| Order | Last in, first out (LIFO) | First in, first out (FIFO) |
| Python | `list`: `append`, `pop` | `deque`: `append`, `popleft` |
| Typical | Undo, brackets, depth-first search | Jobs, breadth-first search, buffers |

**Monotonic stack:** the values on the stack only ever fall (or only rise).

```
30          stack: 30
28          stack: 30 28
27          stack: 30 28 27
31  → solves 27, 28 and 30      stack: 31
```

Every item goes on once and comes off at most once, so it takes `O(n)`, although there's a loop inside a loop.

## How

Ask what you put on the stack:

- **Brackets:** the ones that are still open.
- **Next larger value:** the positions that are still waiting.
- **Calculator:** numbers and operators that aren't finished.
- **Undo:** the last state, and a second stack for redo.

A queue made of two stacks: push onto the first one. To take, use the second. If it's empty, tip the first over into it, and the order is reversed.

## Gotcha

An unlimited queue hides a problem instead of solving it. If work arrives faster than it's done, the queue grows until the memory is full. Give it a maximum size, and decide what happens then: wait, refuse or drop.
