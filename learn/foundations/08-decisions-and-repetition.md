---
title: Decisions and repetition
module: 2
minutes: 8
keyidea:
  - Every program is built from three moves **sequence** (do this, then that), **decision** (if) and **repetition** (loop).
  - Conditions are **true/false questions**. Combine them with and, or, not, and be careful with the edges (< versus ≤).
  - A loop needs a clear **end**. Most loop bugs are being off by one at the start or the finish.
reasoning:
  - kind: bug
    prompt: |
      Delivery is free for orders **of ₹499 or more**. The code says:
      ```
      if total > 499:
          delivery_fee = 0
      else:
          delivery_fee = 30
      ```
      Which customer gets the wrong fee?
    choices:
      - text: "A customer with a ₹500 order."
        why: 500 > 499 is true, so they get free delivery. Correct.
      - text: "A customer with exactly ₹499."
        correct: true
        why: |
          The rule says 499 *or more*, but `499 > 499` is false, so they pay ₹30. The condition should be `total >= 499`. Boundaries are where conditions break, so always test the exact edge value.
      - text: "A customer with a ₹100 order."
        why: They should pay the fee, and they do.
    takeaway: |
      When you write a condition, test three values: just below the edge, exactly on it, and just above it.
video:
  why:
    - show: "Teach me to make tea"
      say: "Explain how to make tea, but to someone who takes every word literally. Add sugar if they want it. Keep stirring until it's gone. You've just used a decision, and a loop, without noticing."
    - show: "Three moves"
      say: "Any procedure, from making chai to processing a refund, is made of just three moves. Do steps in order. Make choices. And repeat. Computers understand exactly these three."
  how:
    - show: "Sequence, decision, loop"
      say: "For each cancelled order, that's a loop. If it was cancelled within ten minutes, refund everything, otherwise keep the delivery fee. That's a decision. Then send the refund. That's sequence."
      code: |
        for order in cancelled:
            if minutes(order) <= 10:
                refund = order.total
            else:
                refund = order.total - order.fee
    - show: "Writing it exposes vague rules"
      say: "Notice how many questions one English sentence skipped. Is within ten minutes less than, or less than or equal? Ten minutes from ordering, or from paying? Writing logic down forces you to decide."
    - show: "Test the edges"
      say: "And conditions break at their edges. Free delivery from four ninety nine? Then test four ninety eight, four ninety nine, and five hundred. The bug is almost always exactly on the line."
    - show: "How does it stop?"
      say: "And with every loop, ask the obvious question. How does this end? Keep stirring until it dissolves. Fine. But what if someone gave you sand? You'd be there forever, and so would your program."
  recap:
    - show: "Three building blocks"
      say: "Sequence, decision and repetition build every program."
    - show: "Check just below, on, and above"
      say: "And for every condition, test the value just below the edge, exactly on it, and just above it."
    - show: "Say it in words first"
      say: "So before you write any code, say it in plain words to a friend. If your friend asks a question, that's a hole you haven't filled in yet."
---
## Why

Any procedure you can describe, from making chai to processing a refund, is made of three moves: do steps in order, make choices, and repeat. Computers understand exactly these three. Learn to see them and you can turn any process in the real world into a program (or into SQL, or a spreadsheet formula).

```guess
q: "\"Free delivery from ₹499.\" Which order value is most likely to reveal a bug?"
options:
  - "₹100"
  - "₹499"
  - "₹5,000"
answer: 1
why: "Mistakes sit on the border: did somebody write `>` instead of `>=`? Test 498, 499 and 500."
```

## What

- **Sequence:** steps happen in order. Swap two lines and you often get a different result.
- **Decision (`if`):** ask a true/false question and choose a path.
  - Combine questions: `and` (both must be true), `or` (at least one), `not` (flip it).
- **Repetition (loops):** do something for every item (`for each order in orders`) or until something becomes true (`while not delivered`).

## How

Translate a business rule into these moves. A refund rule: *"Refund in full if the order was cancelled within 10 minutes, otherwise refund the item price but not delivery."*

```
for each order in cancelled_orders:          # repetition
    if minutes_since_placed(order) <= 10:    # decision
        refund = order.total
    else:
        refund = order.total - order.delivery_fee
    send_refund(order, refund)               # sequence
```

Notice how many decisions hide inside one English sentence: "within 10 minutes" means `<= 10`, not `< 10`. Is the 10 minutes from placing the order or from paying? The program forces you to answer questions the sentence skipped. That's a feature: **writing logic down exposes vague rules.**

Loops have their own classic bug: **off by one**. Looping over 10 items with positions 0 to 9, a loop that runs "while i <= 10" touches an 11th item that doesn't exist.

## Gotcha

Conditions with `or` and `not` are easy to get backwards. "Not (A or B)" means "neither A nor B", which is "not A **and** not B". When a condition gets long, give its parts names (`is_late = ...`, `is_premium = ...`) so you can read it like a sentence.
