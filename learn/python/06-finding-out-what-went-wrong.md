---
title: "Finding out what went wrong"
module: 0
minutes: 11
keyidea:
  - "Read the **last line** first (what), then the lowest line that belongs to **your** file (where)."
  - "No error but a wrong result? Look at the values **in the middle**, and halve the distance each time."
  - "Make the problem small: the shortest input that still fails usually shows you the cause."
code:
  - title: "three bugs in ten lines"
    prompt: |
      `average_paid(orders)` should return the average total of all **paid** orders, or `None` if there aren't any. It contains three mistakes. Find them by looking at the values in between.
    starter: |
      def average_paid(orders):
          total = 0
          for o in orders:
              if o["status"] == "paid":
                  total += float(o["total"])
          return total / len(orders)

      orders = [
          {"status": "paid",      "total": "1,200"},
          {"status": "Paid ",     "total": "800"},
          {"status": "cancelled", "total": "999"},
      ]
      print(average_paid(orders))       # should be 1000.0
    solution: |
      def average_paid(orders):
          total, count = 0, 0
          for o in orders:
              if o["status"].strip().lower() == "paid":
                  total += float(o["total"].replace(",", ""))
                  count += 1
          return total / count if count else None

      orders = [
          {"status": "paid",      "total": "1,200"},
          {"status": "Paid ",     "total": "800"},
          {"status": "cancelled", "total": "999"},
      ]
      print(average_paid(orders))       # should be 1000.0
    tests: |
      def t(*rows): return average_paid([{"status": s, "total": x} for s, x in rows])
      assert t(("paid", "1,200")) == 1200, "'1,200' contains a comma. Remove it before converting."
      assert t(("paid", "100"), ("Paid ", "300")) == 200, "'Paid ' has a capital letter and a space. Tidy up the status before you compare it."
      assert t(("paid", "100"), ("cancelled", "50")) == 100, "Divide by the number of paid orders, not by all of them."
      assert t(("cancelled", "50")) is None, "If nobody has paid, return None."
      assert average_paid([]) is None, "Without orders, return None."
    hints:
      - "The first error message tells you about one of them. The other two are the quiet kind."
      - "`text.strip().lower()` removes spaces at the ends and capital letters."
      - "Count the paid orders in the loop, and divide by that."
reasoning:
  - kind: bug
    prompt: "`AttributeError: 'NoneType' object has no attribute 'lower'` appears in `name.lower()`. Where's the cause most likely?"
    choices:
      - text: "In the `lower` method."
        why: "Somebody would have noticed that by now."
      - text: "Earlier: whatever produced `name` returned `None`."
        correct: true
        why: "The error appears where the value is used. The cause is where it was made."
      - text: "Python needs an update."
        why: "The message is quite clear: there's no name."
    takeaway: "The place where it crashes is often not the place where it went wrong."
video:
  why:
    - show: "The light doesn't work"
      say: "You flip the switch, and nothing. Do you call an electrician and have the house rewired? No. You try the bulb in a different lamp. Then you look at the fuse. You ask small questions, and each one rules something out. That's debugging. It isn't a talent, it's a habit."
  how:
    - show: "The loud kind"
      say: "There are two kinds of mistake. The loud kind stops and shouts. That's the friendly one. Read the last line. It says what. Then go up until you see the name of your own file. That's where. Everything between those is somebody else's library, and it's probably innocent."
      points: ["Last line: what", "Your file, lowest line: where", "Library lines: usually skip"]
    - show: "The quiet kind"
      say: "Then there's the quiet kind. The program runs, it looks happy, and the number's wrong. Nobody's shouting. So you have to go and look. Print the value in the middle. Is it still right here? Then the mistake's further down. Is it wrong already? Then it's above."
      points: ["Right in the middle? Look below", "Wrong already? Look above", "Repeat, half each time"]
    - show: "Look at what it really is"
      say: "When you print, print it so that you can see everything. There's a way to show the quotation marks. And then suddenly you see, ah, there's a space after Pune. Of course it didn't match. You'd never have spotted that otherwise."
      code: |
        print(repr(city))      # 'Pune ' with a space
        print(type(total))     # <class 'str'>
    - show: "Make it tiny"
      say: "And if you're stuck, make it tiny. Fifty thousand rows don't work? Try half. Then half of that. At some point you've got a single row in front of you, and you think, oh. That row has no date."
  recap:
    - show: "Explain it to a duck"
      say: "There's an old trick. Explain your code to a rubber duck, one line at a time. Halfway through, you'll stop and say, hang on, that can't be right. The duck's very good at this."
    - show: "One change at a time"
      say: "Just don't change five things at once and hope. If it works afterwards, you won't know why. And what you don't understand comes back, usually on a Friday."
---
## Why

You'll spend more time finding mistakes than writing code. With a method, each step gets you closer. Without one, you change things at random until something seems to work.

```guess
q: "A report shows a total of 0, without any error. Where do you look first?"
options:
  - "At the last line of the program"
  - "At the data in the middle: how many rows are left after the filter?"
  - "At the installation of Python"
answer: 1
why: "A sum of 0 often means that nothing was left to add. One look at the row count halves the search."
```

## What

| Error | Usually means |
|---|---|
| `KeyError: 'city'` | A dict or table has no such name |
| `TypeError: ... 'str' and 'int'` | A number is still text |
| `AttributeError: 'NoneType' ...` | Something returned `None`, look one step earlier |
| `ValueError: invalid literal for int()` | The text isn't a number, for example `"1,200"` |
| `IndexError` | The list is shorter than you thought |
| `ModuleNotFoundError` | Not installed, or a different Python is running |

## How

1. **Reproduce it.** Same input, same mistake, every time.
2. **Read** the last line and find the place in your file.
3. **Guess one cause,** and say what you'd expect to see if it were true.
4. **Look:** `print(repr(x), type(x), len(rows))`, or stop there with `breakpoint()`.
5. **Fix it,** then keep the small failing input as a test, so the mistake can't come back unnoticed.

Catch only the errors that you expect, and only around the line where they happen:

```python
try:
    amount = float(text)
except ValueError:
    bad_rows.append(row)        # keep it and report it later
```

## Gotcha

`except: pass` makes every problem invisible, including spelling mistakes in your own code. The script reports success, and the numbers are wrong for months.
