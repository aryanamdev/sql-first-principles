---
title: "Windows, dates and gaps in pandas"
module: 1
minutes: 13
keyidea:
  - "`transform`, `shift`, `rank` and `cumsum` are the **window functions** of pandas."
  - "**Sort first.** \"The previous row\" only means something in a known order."
  - "Before you compare months, fill the **missing days**. A day without sales has no row at all."
code:
  - title: "running total and change"
    prompt: |
      `rows` contains `shop`, `day` and `sales` in any order. Write `add_windows(rows)`: return new dicts sorted by shop and day, each with

      - `running`: the sum of the shop's sales so far, including this day,
      - `change`: the difference from the shop's previous row, or `None` for its first.
    starter: |
      rows = [
          {"shop": "Pune",   "day": "2026-03-02", "sales": 50},
          {"shop": "Mumbai", "day": "2026-03-01", "sales": 80},
          {"shop": "Pune",   "day": "2026-03-01", "sales": 40},
          {"shop": "Mumbai", "day": "2026-03-02", "sales": 70},
      ]

      def add_windows(rows):
          return rows

      for r in add_windows(rows): print(r)
    solution: |
      rows = [
          {"shop": "Pune",   "day": "2026-03-02", "sales": 50},
          {"shop": "Mumbai", "day": "2026-03-01", "sales": 80},
          {"shop": "Pune",   "day": "2026-03-01", "sales": 40},
          {"shop": "Mumbai", "day": "2026-03-02", "sales": 70},
      ]

      def add_windows(rows):
          result, last = [], {}
          for r in sorted(rows, key=lambda r: (r["shop"], r["day"])):
              prev = last.get(r["shop"])
              new = {**r,
                     "running": r["sales"] + (prev["running"] if prev else 0),
                     "change": r["sales"] - prev["sales"] if prev else None}
              last[r["shop"]] = new
              result.append(new)
          return result

      for r in add_windows(rows): print(r)
    tests: |
      r = add_windows(rows)
      assert [(x["shop"], x["day"][-2:]) for x in r] == [("Mumbai", "01"), ("Mumbai", "02"), ("Pune", "01"), ("Pune", "02")], "Sort by shop, then by day."
      assert [x.get("running") for x in r] == [80, 150, 40, 90], "The running total should start again for each shop: 80, 150, 40, 90."
      assert [x.get("change", "missing") for x in r] == [None, -10, None, 10], "The first row of each shop has no previous one, so its change is None."
      assert "running" not in rows[0], "Return new dicts and leave the original rows as they are."
      assert add_windows([]) == [], "An empty list stays empty."
    hints:
      - "`sorted(rows, key=lambda r: (r[\"shop\"], r[\"day\"]))` sorts by both."
      - "Remember the last finished row of each shop in a dict."
      - "`{**r, \"running\": ...}` makes a copy with extra fields."
reasoning:
  - kind: data
    prompt: "A kiosk reports average daily sales of ₹9,000 for March. The month's total is ₹1,80,000. What do you check?"
    choices:
      - text: "The currency."
        why: "Both numbers are in rupees."
      - text: "How many days are in the average. 1,80,000 ÷ 9,000 = 20 days, but March has 31."
        correct: true
        why: "Days without sales have no rows. Decide whether they should count as 0. Over 31 days, the average is about ₹5,800."
      - text: "Whether March was a good month."
        why: "First you need to know what was measured."
    takeaway: "The row that's missing changes your average, and never complains."
video:
  why:
    - show: "Yesterday plus today"
      say: "Your bank app shows two columns. What you spent, and what's left. That second column's odd, if you think about it. Each line needs to know about the line above it. A normal calculation can't do that. It only looks at one row at a time. For that, you need a window."
  how:
    - show: "Look at your neighbour"
      say: "So shift is the simplest one. It pushes a column down by one. Now, in each row, you've got today's number, and yesterday's, side by side. Subtract, and you've got the change. That's all there is to growth compared with last month."
      code: |
        df = df.sort_values(["shop", "day"])
        df["yesterday"] = df.groupby("shop")["sales"].shift(1)
        df["change"] = df["sales"] - df["yesterday"]
    - show: "Every shop for itself"
      say: "But careful. If the first day of the Pune shop sits right under the last day of the Mumbai shop, then Pune gets compared with Mumbai. So you say, per shop, please. Each one gets its own little window. And the first day has nothing to look at, so it's empty. That's correct."
    - show: "The day that isn't there"
      say: "And here's the sneaky one. On Sunday the shop was closed. So is there a row with a zero? No. There's no row at all. Then the row above Monday is Saturday, and you call that yesterday. Your average is too high, too, because it only counts the days when something was sold."
      points: ["Closed on Sunday: no row", "\"Previous row\" is Saturday", "Fix: a full calendar, gaps = 0"]
  recap:
    - show: "Always sort, always check"
      say: "So, three habits. Sort before you look at neighbours. Say, per what. And count your days. If March has twenty nine rows, then somebody's missing."
---
## Why

Growth, running totals, ranks and "time since the last order" all need other rows. In SQL those are window functions. pandas has the same ideas under other names.

```guess
q: "Rows of two shops are sorted by day, and you use `shift(1)` without `groupby`. What happens?"
options:
  - "An error"
  - "A shop's row may be compared with the other shop"
  - "Nothing changes"
answer: 1
why: "`shift` takes whatever stands in the line above. With `groupby(\"shop\")`, every shop only sees its own rows."
```

## What

| SQL | pandas |
|---|---|
| `lag(x) OVER (PARTITION BY shop ORDER BY day)` | `df.groupby("shop")["x"].shift(1)` |
| `sum(x) OVER (... ORDER BY day)` | `.groupby("shop")["x"].cumsum()` |
| `avg(x) OVER (PARTITION BY shop)` | `.groupby("shop")["x"].transform("mean")` |
| `row_number()` | `.groupby("shop").cumcount() + 1` |
| 7-row moving average | `.rolling(7).mean()` |

They all rely on the order, so begin with `df.sort_values(["shop", "day"])`.

## How

**Dates:**

```python
df["day"] = pd.to_datetime(df["day"], format="%d/%m/%Y")   # say the format
df["month"] = df["day"].dt.to_period("M")
```

Without a format, `03/04/2026` may be read as March or as April.

**Fill the gaps** before calculating averages:

```python
all_days = pd.date_range("2026-03-01", "2026-03-31")
daily = (df.groupby("day")["sales"].sum()
           .reindex(all_days, fill_value=0))
```

Fill with 0 only if "no row" really means "no sales". If the till was broken, the value is unknown, not zero.

## Gotcha

After sorting or filtering, rows keep their old index. If you then put columns of two tables next to each other, pandas matches them **by index**, not by position. Use `reset_index(drop=True)` or join on a real key.
