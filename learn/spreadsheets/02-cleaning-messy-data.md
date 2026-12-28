---
title: "Cleaning messy data"
module: 1
minutes: 9
keyidea:
  - "Numbers and dates stored as **text** look right and calculate wrong. Test with `ISNUMBER`."
  - "Decide what counts as a **duplicate** before removing any, and find out what a **blank** means before filling it."
  - "Clean in **new columns** and keep the raw data untouched, so every step can be checked and repeated."
reasoning:
  - kind: bug
    prompt: "You import 500 orders. `=COUNT(C2:C501)` on the amount column says 463, but you can see an amount in every row. What is the best next step?"
    choices:
      - text: "Report the total of the 463 and mention a small gap."
        why: "You would be leaving out 37 real orders without knowing which."
      - text: "Find the 37 that are text (`ISNUMBER` is false), see why, and convert them in a new column."
        correct: true
        why: "`COUNT` counts only real numbers. The 37 probably contain spaces, a ₹ sign or a comma. Converting in a new column keeps the raw data as proof."
      - text: "Retype those rows by hand."
        why: "It works today, leaves no record, and must be repeated with every new export."
    takeaway: "If a count disagrees with your eyes, some values are not the type they look like."
video:
  why:
    - show: "A total of zero"
      say: "You've got a column of forty sales. You can see the numbers. You type sum. And it says zero. You check it again. Zero. You start to wonder whether you've forgotten how addition works."
    - show: "They only look like numbers"
      say: "You haven't. Those aren't numbers. They're text, dressed up as numbers. They came out of some old system, with an invisible space, and the sheet's too polite to tell you."
  how:
    - show: "Look at which side they lean on"
      say: "There's a quick way to spot it. By default, numbers lean to the right of the cell, and text leans to the left. So glance down the column. If a few are leaning the wrong way, those are your troublemakers. Then turn them into real numbers."
      points: ["Numbers sit on the right", "Text sits on the left", "=ISNUMBER(A2) settles it", "=VALUE(TRIM(A2)) fixes it"]
    - show: "Is this March or December?"
      say: "Dates are worse. Three, slash, twelve. Is that the third of December, or the twelfth of March? It depends on whose computer opened the file. So check one date that can't be misread. If you see a day above twelve, you'll know which way round it is."
      points: ["03/12: December or March?", "25/12: only one way to read it", "Store as 2026-12-03"]
    - show: "Same person, or same name?"
      say: "Then duplicates. Don't just press the button. Two rows for Priya Shah. Is that the same person, twice, or two different people called Priya? Decide what makes a row the same. Usually it's an id, or an email. Hardly ever a name."
    - show: "What is this blank telling you?"
      say: "And blanks. A blank might mean zero. Or it might mean, nobody asked. Or, it's coming tomorrow. If you fill it with zero because it looks tidier, you've just made up data."
  recap:
    - show: "Never touch the original"
      say: "So here's the golden rule. Keep the raw sheet, exactly as it came, and don't touch it. Do your cleaning in new columns next to it. One day somebody's going to ask, where did this number come from? And you'll be able to show them, step by step."
---
## Why

Exports from other systems arrive with stray spaces, text pretending to be numbers and three spellings of the same city. Every formula after that inherits the problem. Cleaning first is slower for an hour and faster for a month.

```guess
q: "You see 40 amounts in a column, and `SUM` gives 0. What's most likely?"
options:
  - "The function is broken"
  - "The amounts are stored as text"
  - "The sum really is 0"
answer: 1
why: "`SUM` skips text without a warning. A stray space or ₹ sign is enough to turn a number into text."
```

## What

The usual problems, and how to spot them:

| Problem | How it shows | Fix |
|---|---|---|
| Number stored as text | `SUM` gives 0, aligned left | `=VALUE(TRIM(A2))` |
| Invisible characters | `=LEN(A2)` is bigger than it looks | `=TRIM(CLEAN(A2))` |
| Mixed case | `Pune` and `PUNE` in one list | `=PROPER(TRIM(A2))` |
| Two things in one cell | `Shah, Priya` | Split text to columns, `TEXTSPLIT` or `SPLIT` |
| Text dates | Can't sort by month | `=DATE(year, month, day)` from the parts |

`TRIM` does not remove the non-breaking space that web pages use. If it survives, use `=SUBSTITUTE(A2, CHAR(160), "")`.

## How

1. **Copy the raw data** to its own sheet named `raw`. Never edit it.
2. **Profile each column:** count rows, blanks, and distinct values. `=UNIQUE(B2:B500)` shows every spelling at a glance.
3. **Clean in new columns** beside the raw ones.
4. **Duplicates:** choose the key (order id, email), then count with `=COUNTIF(A:A, A2)`. Look at a few pairs before deleting.
5. **Blanks:** ask what they mean, then keep, fill or label them.
6. **Reconcile:** does the row count and the total still match the source?

## Gotcha

Opening a CSV by double-clicking lets the spreadsheet guess types. It can drop the leading zero from `0221234567`, turn a long id into `1.23E+15` and turn codes like `MAR1` into dates. Import the file instead and set those columns to text.
