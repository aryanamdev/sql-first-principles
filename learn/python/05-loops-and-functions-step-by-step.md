---
title: "Loops and functions, step by step"
module: 0
minutes: 12
keyidea:
  - "A loop needs three things: a **start value**, a **step** for each item, and something to do **after** the last one."
  - "A function takes input and **returns** a result. `print` only shows it, nobody can calculate with it."
  - "Get it right for **one** item first, then loop, then wrap it in a function."
code:
  - title: "the biggest order per city"
    prompt: |
      Write `biggest(orders)`. It returns a dict: city → the **id** of its largest order. If two orders are equally large, keep the first one. Don't change `orders`.
    starter: |
      orders = [
          {"id": 1, "city": "Pune",   "total": 420},
          {"id": 2, "city": "Mumbai", "total": 380},
          {"id": 3, "city": "Pune",   "total": 510},
          {"id": 4, "city": "Pune",   "total": 510},
      ]

      def biggest(orders):
          for o in orders:
              return {o["city"]: o["id"]}     # what's wrong here?

      print(biggest(orders))
    solution: |
      orders = [
          {"id": 1, "city": "Pune",   "total": 420},
          {"id": 2, "city": "Mumbai", "total": 380},
          {"id": 3, "city": "Pune",   "total": 510},
          {"id": 4, "city": "Pune",   "total": 510},
      ]

      def biggest(orders):
          best = {}
          for o in orders:
              city = o["city"]
              if city not in best or o["total"] > best[city]["total"]:
                  best[city] = o
          return {city: o["id"] for city, o in best.items()}

      print(biggest(orders))
    tests: |
      assert biggest(orders) == {"Pune": 3, "Mumbai": 2}, "Expected Pune: 3 and Mumbai: 2. If Pune gives 4, use > instead of >=. If a city is missing, look at where your return is."
      assert biggest([]) == {}, "Without orders, return an empty dict."
      assert biggest([{"id": 9, "city": "Goa", "total": -5}]) == {"Goa": 9}, "A negative total (a refund) should work too, so don't start from 0."
    hints:
      - "Keep the best **order** for each city in a dict, and compare its total with the new one."
      - "The first order of a city always wins: `if city not in best or ...`."
      - "Build the ids at the end, after the loop."
reasoning:
  - kind: bug
    prompt: "`result = clean(rows)` prints the right rows, but `result` is `None`. Why?"
    choices:
      - text: "The rows are empty."
        why: "They were printed, so they exist."
      - text: "The function prints its result instead of returning it."
        correct: true
        why: "A function without `return` gives back `None`. Printing only shows the value on the screen."
      - text: "`clean` is a reserved word."
        why: "It isn't. You'd get an error if it were."
    takeaway: "Print is for people, return is for the program."
video:
  why:
    - show: "Counting coins"
      say: "You've emptied your pockets onto the table, and you want to know how much is there. What do you do? You start at zero. You pick up a coin, add it, put it aside. Next coin. And when there are none left, you say the number. You've just run a loop."
  how:
    - show: "Three moments"
      say: "So whenever you write a loop, ask three questions. What do I know before I start? What do I do with each one? And what do I say at the end? Nearly all the mistakes that beginners make come from mixing those up."
      points: ["Before: total = 0", "For each: total += coin", "After: return total"]
    - show: "Said too early"
      say: "Here's the classic. Somebody writes return inside the loop. So it picks up the first coin, says, five rupees, and goes home. The rest of the coins are still on the table. One bit of indentation, that's the whole difference."
      code: |
        def total(coins):
            result = 0
            for c in coins:
                result += c
            return result      # after the loop, not inside it
    - show: "Telling and handing over"
      say: "Then there's print and return. Print is like calling the answer across the room. Everyone hears it, and then it's gone. Return hands you a piece of paper with the number on it. You can take that and do something else with it."
    - show: "One first, then all"
      say: "And my favourite trick. Don't write the loop first. Take one single order, and get the calculation right for that. Then put the loop around it. Then give it a name. Three small steps, and each one's easy."
      points: ["Works for one order", "Loop around it", "Name it: a function"]
  recap:
    - show: "The short form"
      say: "Later you'll see people write it all in one line. It's lovely, and it says the same thing. But if you can't read it aloud, use the long one. Nobody hands out prizes for short."
---
## Why

Nearly every script does one thing for each row, file or customer. If you can build a loop reliably and give it a name, most analyst scripts are only a few of these in a row.

```guess
q: "`return` stands inside the loop by mistake. What does `total([5, 10, 2])` give?"
options:
  - "17"
  - "5"
  - "An error"
answer: 1
why: "The function ends at the first `return`, after the first coin. No error appears, which makes this mistake hard to notice."
```

## What

```python
def average_order(orders, city=None):
    """Average total, optionally for one city. None if there are no orders."""
    total, count = 0, 0
    for o in orders:
        if city is not None and o["city"] != city:
            continue                     # skip this one
        total += o["total"]
        count += 1
    return total / count if count else None
```

- `city=None` is a **default**: you can leave it out.
- `continue` jumps to the next item, `break` leaves the loop.
- The last line handles the empty case. Without it, you'd divide by zero.

**Comprehensions** build a list or dict in one readable line:

```python
totals = [o["total"] for o in orders if o["city"] == "Pune"]
by_id  = {o["id"]: o for o in orders}
```

## How

Useful helpers for loops:

| You want | Write |
|---|---|
| The position as well | `for i, x in enumerate(xs):` |
| Two lists side by side | `for name, price in zip(names, prices):` |
| Keys and values of a dict | `for city, n in counts.items():` |
| Sorted by something | `sorted(orders, key=lambda o: o["total"], reverse=True)` |

A good function does one job, has a name that says what it returns, and doesn't quietly change its inputs.

## Gotcha

Never use a list as a default value: `def add(x, items=[])`. The list is created once and shared by every call, so the items pile up. Write `items=None` and create the list inside.
