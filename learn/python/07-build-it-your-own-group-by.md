---
title: "Build it: your own group by"
module: 1
minutes: 13
keyidea:
  - "**Split, apply, combine**: sort the rows into groups, calculate for each group, collect the results."
  - "`groupby` in pandas drops rows with a missing key unless you write `dropna=False`."
  - "Decide first what **one row of the result** stands for. Then the code is easy."
code:
  - title: "group by, by hand"
    prompt: |
      Write `group_sum(rows, key, value)`. It returns a list of dicts with `key`, `"count"` and `"sum"`, one for each group, sorted by `"sum"` from largest to smallest.

      Keep rows with a missing key as a group called `None`. Skip missing **values** (`None`) in the sum, but count the row.
    starter: |
      rows = [
          {"city": "Pune",   "total": 420},
          {"city": "Mumbai", "total": 900},
          {"city": "Pune",   "total": None},
          {"total": 90},
      ]

      def group_sum(rows, key, value):
          return []

      for r in group_sum(rows, "city", "total"): print(r)
      print("rows in:", len(rows))
    solution: |
      rows = [
          {"city": "Pune",   "total": 420},
          {"city": "Mumbai", "total": 900},
          {"city": "Pune",   "total": None},
          {"total": 90},
      ]

      def group_sum(rows, key, value):
          groups = {}
          for r in rows:
              k = r.get(key)
              g = groups.setdefault(k, {key: k, "count": 0, "sum": 0})
              g["count"] += 1
              if r.get(value) is not None:
                  g["sum"] += r[value]
          return sorted(groups.values(), key=lambda g: g["sum"], reverse=True)

      for r in group_sum(rows, "city", "total"): print(r)
      print("rows in:", len(rows))
    tests: |
      r = group_sum(rows, "city", "total")
      assert len(r) == 3, "There should be three groups: Mumbai, Pune and None."
      assert [g["city"] for g in r] == ["Mumbai", "Pune", None], "Sort by sum, largest first: Mumbai 900, Pune 420, None 90."
      assert r[1] == {"city": "Pune", "count": 2, "sum": 420}, "Pune has 2 rows and a sum of 420. The missing total is skipped in the sum but the row counts."
      assert sum(g["count"] for g in r) == len(rows), "The counts must add up to the number of rows."
      assert group_sum([{"day": 1, "n": 2}], "day", "n") == [{"day": 1, "count": 1, "sum": 2}], "Use the names given in key and value, not 'city' and 'total'."
    hints:
      - "`row.get(key)` gives `None` if the key is missing."
      - "`groups.setdefault(k, {...})` returns the group, and creates it the first time."
      - "Sort at the end: `sorted(..., key=lambda g: g[\"sum\"], reverse=True)`."
reasoning:
  - kind: bug
    prompt: "Average order value: Pune ₹400 (10 orders), Mumbai ₹600 (990 orders). A script reports ₹500 overall. What went wrong?"
    choices:
      - text: "Nothing, (400 + 600) ÷ 2 is 500."
        why: "That gives 10 orders in Pune as much weight as 990 in Mumbai."
      - text: "It averaged the averages. The right answer is close to ₹598."
        correct: true
        why: "(10 × 400 + 990 × 600) ÷ 1,000 = 598. Add up the sums, then divide by all orders."
      - text: "Mumbai was counted twice."
        why: "There's no sign of that."
    takeaway: "Say what one row means, group, and check that nobody got lost."
video:
  why:
    - show: "Sorting the washing"
      say: "You've got a mountain of washing in front of you. How many socks does each person have? You wouldn't run through the entire mountain once for each person. You'd make piles. Yours, mine, the children's. Then you count each pile. That's a group by. And you've been doing it for years."
  how:
    - show: "Piles, count, list"
      say: "It always has three steps. Make the piles. Do something with each pile, count it, add it up, whatever. And then write the results into one little list, one line for each pile. Split, apply, combine."
      points: ["Split: one pile per city", "Apply: count or add up", "Combine: one row per pile"]
    - show: "How it's really done"
      say: "And how does the computer make the piles? With a dict. For each row, it looks at the city, finds the right pile, and puts the row on it. One walk through the data, and it's done. You could write that yourself. You will, in a minute."
    - show: "What about the odd sock?"
      say: "Now, the odd sock. Some rows have no city at all. Which pile do they go on? Pandas, by default, quietly throws them away. SQL makes a pile for them. And that's why your two totals don't match, and why somebody's been looking for the difference since this morning."
      points: ["SQL: a group for NULL", "pandas: dropped by default", "dropna=False keeps them"]
    - show: "What's one row?"
      say: "And before you write anything, say one sentence. One row in my result is a city. Or, one row's a city in a month. If you can say that sentence, you know what to group by. If you can't, then don't type yet."
  recap:
    - show: "Build it, then use the real one"
      say: "So build a small one in the exercise. Then use the real one for work, please. It's faster and it's been tested by half the planet. But from then on, you'll know what it's doing."
---
## Why

"Per city", "per month", "per customer": most business questions contain a "per". Knowing what happens inside a group-by helps you notice when rows disappear or appear twice.

```guess
q: "The table has 1,000 orders, 40 of them without a city. `df.groupby(\"city\")[\"id\"].count().sum()` gives:"
options:
  - "1,000"
  - "960"
  - "An error"
answer: 1
why: "pandas leaves out missing keys unless you say `dropna=False`. Compare the sum of the groups with the total every time."
```

## What

```python
report = (
    orders.groupby("city", dropna=False)
          .agg(orders=("id", "count"),
               sales=("total", "sum"),
               customers=("customer_id", "nunique"))
          .reset_index()
)
```

| SQL | pandas |
|---|---|
| `GROUP BY city, month` | `.groupby(["city", "month"])` |
| `count(*)` | `.size()` |
| `count(total)` | `("total", "count")`, skips missing values |
| `HAVING count(*) > 10` | filter **after** `agg`: `report[report["orders"] > 10]` |

`.agg` makes one row per group. `.transform` gives every original row the value of its group, like a window function:

```python
orders["share"] = orders["total"] / orders.groupby("city")["total"].transform("sum")
```

## How

What happens inside, in plain Python:

```python
groups = {}
for row in rows:                                  # split
    groups.setdefault(row["city"], []).append(row)

result = [{"city": c, "orders": len(g)}           # apply and combine
          for c, g in groups.items()]
```

Check every report like this: do the groups add up to the number of rows you started with?

## Gotcha

An average of averages is wrong when the groups have different sizes. For the overall average, go back to the rows, or keep the sum and the count of each group and divide at the end.
