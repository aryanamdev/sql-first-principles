---
title: "Python basics for analysts"
module: 0
minutes: 10
keyidea:
  - "A **list** keeps things in order, a **dict** finds things by name. Most small data work is a list of dicts."
  - "A **loop** repeats, an **if** decides, a **function** gives a piece of logic a name so you can reuse and test it."
  - "Read an error **from the bottom**: the last line says what went wrong, the lines above say where."
code:
  - title: "totals per city"
    prompt: |
      Write `totals(orders)`, which returns a dict: city → sum of the totals. Orders without a city count under `"unknown"`.
    starter: |
      orders = [
          {"id": 101, "city": "Pune",   "total": 420},
          {"id": 102, "city": "Mumbai", "total": 380},
          {"id": 103, "city": "Pune",   "total": 510},
          {"id": 104, "total": 90},
      ]

      def totals(orders):
          result = {}
          # go through the orders and add each total to its city
          return result

      print(totals(orders))
    solution: |
      orders = [
          {"id": 101, "city": "Pune",   "total": 420},
          {"id": 102, "city": "Mumbai", "total": 380},
          {"id": 103, "city": "Pune",   "total": 510},
          {"id": 104, "total": 90},
      ]

      def totals(orders):
          result = {}
          for o in orders:
              city = o.get("city", "unknown")
              result[city] = result.get(city, 0) + o["total"]
          return result

      print(totals(orders))
    tests: |
      assert totals(orders) == {"Pune": 930, "Mumbai": 380, "unknown": 90}, "Expected Pune 930, Mumbai 380 and unknown 90."
      assert totals([]) == {}, "No orders should give an empty dict."
    hints:
      - "`o.get(\"city\", \"unknown\")` returns \"unknown\" if the order has no city."
      - "`result.get(city, 0) + o[\"total\"]` works for the first order of a city as well."
reasoning:
  - kind: bug
    prompt: "`prices = [\"100\", \"250\"]` was read from a file. `prices[0] + prices[1]` gives `\"100250\"`. Why?"
    choices:
      - text: "Python adds in the wrong order."
        why: "The order is fine. It joined two pieces of text."
      - text: "The values are text, and `+` joins text. Convert first: `int(prices[0]) + int(prices[1])`."
        correct: true
        why: "Data read from files arrives as text. The type decides what `+` means, just like numbers stored as text in a spreadsheet."
      - text: "Lists can't hold numbers."
        why: "They can hold anything."
    takeaway: "When a result looks strange, check the type of the values before the logic."
video:
  why:
    - show: "Forty files, every Monday"
      say: "Every Monday, a colleague of yours opens forty files. She copies one number out of each, and pastes it into a sheet. It takes her till lunch. She's done it for two years. A very short program could do that while the kettle boils."
    - show: "You already know how to think"
      say: "Don't worry about being a programmer. You know what the steps are. Open the file, find the number, write it down, next. Python is just a way to say that, so that the computer can do it for you."
  how:
    - show: "Two kinds of boxes"
      say: "You need two kinds of boxes. A list is like a queue. Things in order, one after another. A dict is like a contact list. You look up a name, and you get what belongs to it."
      points: ["List: in order, by position", "Dict: by name"]
      code: |
        sales = [420, 380, 510]
        order = {"id": 101, "city": "Pune", "total": 420}
    - show: "Do this for each one"
      say: "Then, a loop. For each order in my orders, do this. And the part that's pushed in to the right, that's what gets repeated. In Python, those spaces aren't decoration. They actually mean something."
      code: |
        total = 0
        for order in orders:
            if order["city"] == "Pune":
                total += order["total"]
    - show: "Give it a name"
      say: "If you catch yourself writing the same few lines again, wrap them up and give them a name. That's a function. Now it's one word, and if there's a mistake in it, you only fix it in one place."
      code: |
        def total_for(orders, city):
            return sum(o["total"] for o in orders if o["city"] == city)
    - show: "Red text isn't shouting at you"
      say: "And then one day, a wall of red text. Everyone's stomach drops. Don't read it from the top. Go straight to the last line. KeyError, city. Ah. One of these orders has no city. It was only trying to help."
      points: ["Last line: what went wrong", "Lines above: where", "KeyError: 'city' means no such name"]
  recap:
    - show: "Type it, don't paste it"
      say: "Please type these out yourself, even though it's slower. And break them on purpose. Take away a bracket. See what it says. You'll be far less scared when it happens for real."
    - show: "Start with something boring"
      say: "Your first program should do something boring that you do every week. That's how you'll keep going."
---
## Why

Some work is repetitive, or has too many files for a spreadsheet. A script does it the same way every time, and it is a written record of exactly what was done.

```guess
q: "What does `\"5\" + \"3\"` give in Python?"
options:
  - "8"
  - "\"53\""
  - "An error"
answer: 1
why: "With text, `+` joins. Data read from files is text, so convert it with `int()` or `float()` before you calculate."
```

## What

| Type | Example | Good for |
|---|---|---|
| `int`, `float` | `42`, `3.5` | Counting, measuring |
| `str` | `"Pune"` | Text |
| `bool` | `True` | Yes or no |
| `None` | `None` | No value, like NULL |
| `list` | `[420, 380]` | Things in order |
| `dict` | `{"city": "Pune"}` | Looking up by name |

Positions start at 0, so `sales[0]` is the first item.

## How

A list of dicts is a small table:

```python
orders = [
    {"id": 101, "city": "Pune",   "total": 420},
    {"id": 102, "city": "Mumbai", "total": 380},
    {"id": 103, "city": "Pune",   "total": 510},
]

def total_for(orders, city):
    """Add up the totals of one city's orders."""
    result = 0
    for o in orders:
        if o["city"] == city:
            result += o["total"]
    return result

print(total_for(orders, "Pune"))   # 930
```

**Reading an error:**

```
Traceback (most recent call last):
  File "report.py", line 14, in <module>
    print(total_for(orders, "Pune"))
  File "report.py", line 9, in total_for
    if o["city"] == city:
KeyError: 'city'
```

Bottom line: a dict had no `"city"`. The line above it says where. Use `o.get("city")` to get `None` instead of an error, if a missing city is acceptable.

Common ones: `NameError` (misspelt or not created yet), `TypeError` (wrong kind of value, like `"5" + 3`), `IndexError` (position past the end), `IndentationError` (spaces don't line up).

## Gotcha

`b = a` does not copy a list. Both names point to the same list, so changing `b` changes `a`. Use `b = a.copy()`.
