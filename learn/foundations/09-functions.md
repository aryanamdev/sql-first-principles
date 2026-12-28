---
title: "Functions: naming a piece of logic"
module: 2
minutes: 7
keyidea:
  - A **function** packages a piece of logic behind a name, with **inputs** (parameters) and an **output** (return value).
  - Functions let you think at a higher level, reuse logic, and **test** one piece on its own.
  - The best functions do one job and depend only on their inputs.
reasoning:
  - kind: better
    prompt: |
      The delivery-fee rule (free from ₹499, else ₹30) is copied into the checkout page, the order-history page and the invoice generator. Marketing changes the threshold to ₹399. What design would have made this change safe?
    choices:
      - text: "Leave it copied, and search the code for 499 whenever it changes."
        why: Someone will miss one copy, and customers will see different fees in different places. Searching for a number also finds unrelated 499s.
      - text: "One function `delivery_fee(total)` that every place calls, with the threshold in one spot."
        correct: true
        why: |
          The rule now lives in one place. Change it once and every caller agrees. You can also write a test (`delivery_fee(399) == 0`) that guards it forever.
      - text: "Put the rule in a comment above each copy."
        why: Comments don't run. The copies would still drift apart.
    takeaway: |
      If a rule exists in two places, it will one day exist in two different versions. Give it one home: a function.
video:
  why:
    - show: "The recipe card"
      say: "Your family has a recipe for a particular masala. Nobody explains it each time. They just say, add the masala. One word, and everyone knows what it means. That's a function."
    - show: "Too many rules to hold"
      say: "Real programs have thousands of rules. Nobody can hold all of them in their head. Functions are how engineers cope."
  how:
    - show: "Name a piece of logic"
      say: "A function wraps a piece of logic behind a name. It takes inputs, and gives back an output. Now delivery fee of six fifty is zero, wherever you use it."
      code: |
        def delivery_fee(total):
            if total >= 499:
                return 0
            return 30
    - show: "One rule, one home"
      say: "If the same rule is copied into three pages, one day it will exist in three different versions. Give it one home, and every page agrees."
    - show: "Easy to test"
      say: "And a function that only depends on its inputs can be tested on its own. Delivery fee of four ninety eight should be thirty. If anyone breaks it, the test says so."
    - show: "A good name tells the truth"
      say: "And the name is a promise. If something's called get user, and it quietly sends an email as well, that's a lie. Someone will call it in a loop one day, and ten thousand people will get mail."
  recap:
    - show: "Think in names"
      say: "Functions let you think in names, instead of details."
    - show: "One job, honest name"
      say: "And good functions do one job, have an honest name, and don't quietly change anything else."
    - show: "If you can't name it"
      say: "If you're finding it hard to name one, that's a hint. It's probably doing two jobs. Split it, and the names will come easily."
---
## Why

Real programs have thousands of rules. Nobody can hold all of them in their head at once. Functions are how engineers cope: wrap a piece of logic in a name, then use the name and stop thinking about the inside.

```guess
q: "The delivery fee is calculated in three different places. What will happen sooner or later?"
options:
  - "It gets faster"
  - "One of them won't be updated, and customers see different fees"
  - "Nothing"
answer: 1
why: "A rule should have one home. A function gives it one, and everybody calls that."
```

## What

A **function** has:

- a **name** that says what it does: `delivery_fee`,
- **inputs** (parameters): `total`,
- an **output** (return value): the fee.

```
def delivery_fee(total):
    if total >= 499:
        return 0
    return 30
```

Now `delivery_fee(650)` *is* 0, wherever you use it. You don't re-read the rule; you trust the name.

## How

Functions give you three superpowers:

1. **Abstraction.** You can read `charge(customer, delivery_fee(total) + total)` and understand it without knowing how either function works inside.
2. **Reuse.** One rule, one place. Change it once.
3. **Testing.** A function that depends only on its inputs can be checked on its own: `delivery_fee(498) == 30`, `delivery_fee(499) == 0`.

Good functions follow a few habits:

- **One job.** If the name needs "and" (`validate_and_save_and_email`), split it.
- **Honest names.** A function called `get_user` shouldn't also delete things.
- **No surprises.** The output depends on the inputs, and it doesn't quietly change something else (that's called a *side effect*).

You already used functions without writing them: `COUNT()` and `SUM()` in SQL, `SUMIFS` in a spreadsheet. Someone packaged the logic so you could just use the name.

## Gotcha

Too many tiny functions are as hard to read as one giant one. Split when a piece has a clear name and job, not just because it's long.
