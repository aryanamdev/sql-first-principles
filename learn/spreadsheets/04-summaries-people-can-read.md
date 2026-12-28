---
title: "Summaries people can read"
module: 3
minutes: 9
keyidea:
  - "A **pivot table** is GROUP BY with a mouse: rows are the groups, values are the aggregates."
  - "`SUMIFS` and `COUNTIFS` answer one precise question in one cell, and suit a fixed report."
  - "Choose the chart from the question: compare with bars, change over time with a line, and say the finding in the title."
reasoning:
  - kind: tool
    prompt: "Every Monday you send the same one-page report: six cities, four numbers each, always in the same layout. Which approach fits best?"
    choices:
      - text: "A pivot table you rebuild every week."
        why: "It works, but the layout can shift when a city has no sales, and someone must refresh and format it."
      - text: "A fixed layout with `SUMIFS` and `COUNTIFS` reading from a data sheet."
        correct: true
        why: "The layout never moves, a city with no sales shows 0, and updating means pasting in the new data."
      - text: "Copying numbers by hand from the data."
        why: "Slow, and one slip goes unnoticed because nothing connects the number to its source."
    takeaway: "Explore with a pivot, publish with formulas."
video:
  why:
    - show: "Eight hundred rows in an email"
      say: "You've cleaned it. You've joined it. You're proud of it. So you attach all eight hundred rows, and send them to your manager. And she replies with a question mark."
    - show: "Nobody wants the ingredients"
      say: "She doesn't want your ingredients. She wants dinner. Which city's doing best, and is it getting better or worse? So we need to boil this down."
  how:
    - show: "Drag it into place"
      say: "A pivot table is the quickest way. Put cities down the side, months along the top, and drop sales in the middle. Three drags, and eight hundred rows have become something you can read in one breath. And if you've met group by, that's what this is."
      points: ["Rows: city", "Columns: month", "Values: sum of sales"]
    - show: "One cell, one question"
      say: "A pivot's great for exploring. But when it's a report you send every week, with a fixed shape, you want formulas. SUMIFS says, add up the sales, but only where the city's Pune, and only where the month is March."
      points: ["Add up: sales", "If city is Pune", "And if month is March"]
      code: |
        =SUMIFS(sales!D:D, sales!B:B, "Pune", sales!C:C, "2026-03")
    - show: "Pick the chart from the question"
      say: "Then the picture. Comparing things? Bars, sorted, with the biggest on top. Something over time? A line. Parts of a whole? You could use a pie, if there are two or three slices. With nine slices, nobody can tell anything."
      points: ["Compare: sorted bars", "Over time: a line", "Parts of a whole: stacked bar"]
    - show: "Write the answer in the title"
      say: "And here's the thing that'll make you look ten years more experienced. Don't title your chart, sales by city. Title it, Pune overtook Mumbai in March. Now the chart proves something, and your manager can just forward it."
  recap:
    - show: "Refresh before you send"
      say: "One small warning. In Excel, a pivot doesn't update when the data changes. You have to press refresh. Everybody learns this the hard way. Let it not be you."
    - show: "The ten second test"
      say: "Show your summary to somebody for ten seconds, and take it away. Ask what it said. If they can tell you, send it."
---
## Why

Raw rows answer nothing by themselves. People decide using a few numbers and a shape. Summarising is choosing what to leave out.

```guess
q: "Which chart title helps a manager most?"
options:
  - "\"Sales by city\""
  - "\"Pune overtook Mumbai in March\""
  - "\"Chart 3\""
answer: 1
why: "The first says what's in the chart. The second says what to notice, and the chart then proves it."
```

## What

- **Pivot table:** drag fields to group and aggregate. Best for exploring.
- **`SUMIFS`, `COUNTIFS`, `AVERAGEIFS`:** one formula, one answer. Best for a report whose layout never changes.
- **Chart:** the shape of the answer.

| SQL | Pivot table |
|---|---|
| `GROUP BY city` | City in Rows |
| `sum(sales)` | Sales in Values, set to Sum |
| `WHERE status = 'paid'` | Status in Filters |
| `count(DISTINCT customer)` | Distinct count (needs the data model in Excel, `COUNTUNIQUE` in Sheets) |

## How

A small report:

```
        A        B (Mar)                                              C (Apr)
2   Pune     =SUMIFS(sales!$D:$D, sales!$B:$B, $A2, sales!$C:$C, B$1)  copy across
3   Mumbai   copy down
```

`$A2` locks the city column and `B$1` locks the month row, so one formula fills the grid.

Charts a manager can read:

1. One question per chart.
2. Sort bars by size, not by name.
3. Start bar axes at zero.
4. Label lines directly instead of using a legend when there are few.
5. Put the finding in the title: "Pune overtook Mumbai in March".

## Gotcha

Watch the **grand total** of an average. A pivot's overall average is calculated from all the rows, not as the average of the row averages. That is correct, and it will not match what a colleague gets by averaging the column by hand.
