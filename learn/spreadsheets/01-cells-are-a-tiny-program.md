---
title: "Cells are a tiny program"
module: 0
minutes: 9
keyidea:
  - "A formula is a function of other cells. Change an input and everything that depends on it recalculates."
  - "`A1` moves when you copy it. `$A$1` stays. `$A1` and `A$1` lock only the column or only the row."
  - "A number typed over a formula breaks the chain silently. Keep inputs in one place and formulas everywhere else."
reasoning:
  - kind: bug
    prompt: "`D2` is `=C2*F1`, where `F1` holds the tax rate. It works. You copy it down to `D3:D50` and every other row shows 0. Why?"
    choices:
      - text: "The tax rate can only be used once."
        why: "A cell can be used by any number of formulas."
      - text: "The reference moved: `D3` now reads `F2`, which is empty."
        correct: true
        why: "Copying keeps directions, not addresses. `=C2*$F$1` keeps every row pointing at the rate."
      - text: "The column needs to be formatted as currency."
        why: "Formatting changes how a number looks, not its value."
    takeaway: "Ask of every reference: when I copy this, should it move or stay?"
video:
  why:
    - show: "The number that wouldn't move"
      say: "A friend sends you a budget sheet. You change the rent, and the total changes. Nice. You change the electricity, and the total doesn't move. At all. Somewhere in there, someone got impatient, and typed a number on top of a formula."
    - show: "You're already programming"
      say: "People say, I can't code, I just use Excel. But look at what a formula is. It takes some inputs, it does something, and gives back an answer. And it updates by itself when the inputs change. That's a program. You've been writing them for years."
  how:
    - show: "What a copied formula does"
      say: "So let's understand the one thing that confuses everyone. When you copy a formula down, it doesn't remember the address. It remembers the directions. Two cells to my left. So on the next row, it looks two cells to its left."
      points: ["In C2: =A2*B2", "Copied to C3: =A3*B3", "It remembers directions, not addresses"]
    - show: "Unless you nail it down"
      say: "Usually that's lovely. But if there's one tax rate, sitting in one cell, you don't want the directions to move. So you nail it down with a dollar sign. One dollar for the column, one for the row."
      points: ["=A2*F1 slides to F2: wrong", "=A2*$F$1 stays put: right", "$ before the letter locks the column", "$ before the number locks the row"]
    - show: "Never type over a formula"
      say: "And please, never type over a formula. Not even just for now. There's no warning, and no colour change. It looks perfect. And it'll be wrong for every month after this one."
    - show: "Give your inputs a home"
      say: "So here's how careful people build a sheet. All the things you might change sit together at the top, in one colour. Everything below is formulas. If somebody wants to try a different tax rate, there's one cell to touch, and only one."
  recap:
    - show: "Press the button that shows everything"
      say: "In Excel and in Google Sheets, there's a view that shows formulas instead of results. Turn it on whenever you're given somebody else's file. One plain number, sitting in a column of formulas? You've found it."
---
## Why

Most spreadsheet errors are not wrong formulas. They are formulas pointing at the wrong cell, or a number typed where a formula used to be. Both look fine. If you see the sheet as a small program, you know where to look.

```guess
q: "Cell C2 contains `=A2*F1`. You copy it to C3. What's in C3?"
options:
  - "`=A2*F1`"
  - "`=A3*F1`"
  - "`=A3*F2`"
answer: 2
why: "Both references move down by one, because a formula remembers directions, not addresses. If F1 holds the tax rate, you need `$F$1`."
```

## What

Each cell holds either an **input** (a value someone typed) or a **formula** (a function of other cells). The sheet recalculates every formula whose inputs changed, in the right order.

References come in four kinds:

| Written | When copied | Use for |
|---|---|---|
| `A2` | Row and column move | Row-by-row work |
| `$F$1` | Nothing moves | One rate or assumption |
| `$A2` | Only the row moves | Copying across, same column |
| `A$1` | Only the column moves | Copying down, same header |

## How

A small invoice, with GST in `F1`:

```
C2:  =A2*B2            quantity × price
D2:  =C2*$F$1          tax, always from F1
E2:  =C2+D2            total
```

Copy row 2 down and each line works, because `F1` is locked. Without the dollar signs, row 3 would read `F2`, an empty cell, and charge no tax.

Good habits:

1. **Inputs together**, in one colour, with a label and a unit.
2. **One formula per column.** If row 40 needs something different, add a column that explains why.
3. **No numbers hidden in formulas.** `=C2*0.18` hides a tax rate in a hundred places.
4. **Check with "show formulas"** (`Ctrl` + `` ` ``) to spot typed-over cells.

## Gotcha

Inserting a row at the very bottom of a `SUM(C2:C40)` range may leave the new row outside it. Leave a thin empty row inside the range, or use a proper table, which grows by itself.
