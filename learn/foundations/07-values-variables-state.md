---
title: Values, variables and state
module: 2
minutes: 8
keyidea:
  - A **value** is a piece of data (42, "Asha", true). A **variable** is a name that points to a value.
  - '**Types** say what kind of value it is and what you can do with it: you can add numbers, not a number and a date.'
  - '**State** is everything a program remembers right now. Most bugs are state that changed when you didn''t expect it.'
reasoning:
  - kind: bug
    prompt: |
      ```
      cart_total = 0
      for item in cart:
          cart_total = item.price
      print(cart_total)
      ```
      A cart has items costing 100, 250 and 50. The program prints **50**. What is wrong?
    choices:
      - text: "The loop runs only once."
        why: It runs three times. You can tell because the result is the last price, not the first.
      - text: "Each step replaces the total instead of adding to it. It should be `cart_total = cart_total + item.price`."
        correct: true
        why: |
          `=` means "make this name point to a new value". The loop overwrote the total three times and kept the last price. To accumulate, the new value must be built from the old one.
      - text: "`cart_total` should start at 1, not 0."
        why: Starting at 0 is right for a sum (it's the identity for addition). The bug is in the update.
    takeaway: |
      To trace a bug, follow the state: write down the value of each variable after every step. The wrong step shows itself.
video:
  why:
    - show: "Follow the money"
      say: "You had five hundred rupees this morning, and now you've got eighty. Where did it go? You don't panic. You walk through your day. Tea, auto, lunch. That's all debugging is, really."
    - show: "Follow the state"
      say: "A program is a machine that changes data, step by step. To understand it, or to find out why it went wrong, you need to know exactly what it's holding at each moment."
  how:
    - show: "Values and names"
      say: "A value is a piece of data. Forty two, a name, true or false. A variable is just a name that points to a value."
    - show: "Equals means becomes"
      say: "Read the equals sign as becomes. Balance becomes a thousand. Then balance becomes what it was, minus three hundred. Seven hundred."
      code: |
        balance = 1000
        balance = balance - 300   # 700
    - show: "Trace it on paper"
      say: "The most useful debugging skill there is: trace. Go line by line, and write down every variable after each step. Slow, and it always works. When your table and the program disagree, you've found the bug."
    - show: "Two names, one thing"
      say: "Here's one that surprises people. Sometimes two names point at the same thing. Like two people with a key to the same flat. If one of them moves the sofa, the other one comes home to a surprise."
  recap:
    - show: "State is what it remembers"
      say: "State is everything a program remembers right now."
    - show: "Most bugs are surprise changes"
      say: "And most bugs are state that changed when you didn't expect it. Trace it, and the wrong step shows itself."
    - show: "Pencil and paper"
      say: "It feels a bit childish, writing down each step by hand. Every good engineer I can think of still does it when they're stuck."
---
## Why

A program is a machine that changes data step by step. To reason about it, and to find out why it went wrong, you need a precise mental model of *what it is holding at each moment*. That's all "variables" and "state" really are.

```guess
q: "`a = 5`, then `b = a`, then `a = 8`. What's `b`?"
options:
  - "5"
  - "8"
  - "Nothing"
answer: 0
why: "`b` received the value that `a` had at that moment. When you trace a program, write down the values after every step."
```

## What

- A **value** is a piece of data: `42`, `"Asha"`, `true`, `2026-03-12`.
- A **variable** is a *name* that refers to a value: `age = 21`. Later you can make the name refer to something else: `age = 22`.
- A **type** says what kind of value it is (number, text, true/false, date, list) and what operations make sense. `21 + 1` is 22; `"21" + 1` is an error in some languages and `"211"` in others. Knowing the type tells you which.
- **State** is the set of all values a program is holding right now: the variables, what's in memory, what's in the database.

## How

Read `=` as **"becomes"**, not "equals":

```
balance = 1000          # balance becomes 1000
balance = balance - 300 # balance becomes (what it was) minus 300 → 700
```

The right side is worked out first, using the *current* values. Then the name on the left is pointed at the result.

The most useful debugging skill in all of programming is **tracing**: go through the code line by line and write down every variable's value after each line. It is slow, and it always works. Professional engineers do it in their heads, on paper or with a debugger.

| Step | item.price | cart_total |
|---|---|---|
| start | (none) | 0 |
| 1 | 100 | 100 |
| 2 | 250 | 350 |
| 3 | 50 | 400 |

This is what the *fixed* cart program does. If your table and the program disagree, you have found the bug.

## Gotcha

The less state a piece of code changes, the easier it is to trust. A function that only takes inputs and returns an output (no hidden changes) can be tested in isolation. Code that silently changes shared state is where the "it worked yesterday" bugs live.
