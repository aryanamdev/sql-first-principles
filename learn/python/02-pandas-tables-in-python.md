---
title: "pandas: tables in Python"
module: 1
minutes: 11
keyidea:
  - "A **DataFrame** is a table: named columns, an index for rows, one type per column."
  - "Filter, group and merge map directly to `WHERE`, `GROUP BY` and `JOIN`."
  - "After every merge, **check the row count**. pandas will multiply rows as quietly as SQL does."
code:
  - title: "a merge that checks itself"
    prompt: |
      pandas isn't loaded here, so you'll build the idea yourself. Write `merge(orders, customers)`, a left join on `customer_id`. Add the customer's `name` to each order (`None` if there's no match). If a `customer_id` appears twice in `customers`, raise a `ValueError`.
    starter: |
      orders = [{"id": 1, "customer_id": 7}, {"id": 2, "customer_id": 8}, {"id": 3, "customer_id": 7}]
      customers = [{"customer_id": 7, "name": "Asha"}]

      def merge(orders, customers):
          return orders

      print(merge(orders, customers))
    solution: |
      orders = [{"id": 1, "customer_id": 7}, {"id": 2, "customer_id": 8}, {"id": 3, "customer_id": 7}]
      customers = [{"customer_id": 7, "name": "Asha"}]

      def merge(orders, customers):
          names = {}
          for c in customers:
              if c["customer_id"] in names:
                  raise ValueError(f"customer {c['customer_id']} appears twice")
              names[c["customer_id"]] = c["name"]
          return [{**o, "name": names.get(o["customer_id"])} for o in orders]

      print(merge(orders, customers))
    tests: |
      r = merge(orders, customers)
      assert len(r) == 3, "A left join keeps every order: 3 rows."
      assert [x.get("name", "missing") for x in r] == ["Asha", None, "Asha"], "Order 2 has no customer, so its name should be None."
      try:
          merge(orders, customers + [{"customer_id": 7, "name": "Asha K"}])
          assert False, "A customer who appears twice should raise a ValueError."
      except ValueError: pass
    hints:
      - "First build a dict `customer_id → name`. That's where you'll notice duplicates."
      - "`{**o, \"name\": ...}` makes a copy of the order with one more field."
reasoning:
  - kind: bug
    prompt: "You merge 1,200 orders with a customer table using `how=\"left\"` and get 1,260 rows. What happened?"
    choices:
      - text: "A left merge adds a row for every customer without orders."
        why: "That would be a right or outer merge. A left merge starts from the orders."
      - text: "Some customers appear more than once in the customer table, so their orders were repeated."
        correct: true
        why: "It's the same fan-out as in SQL. `validate=\"many_to_one\"` would have stopped it with an error."
      - text: "pandas counts the header as rows."
        why: "It never does."
    takeaway: "Know how many rows you expect before a merge, and make the code check it."
video:
  why:
    - show: "You've done this already"
      say: "I've got good news. If you've done the SQL lessons, you already know most of pandas. The ideas are exactly the same. It's like moving to a new city where people speak your language, with a different accent."
  how:
    - show: "A table you can hold"
      say: "The main thing's called a data frame. It's just a table, with rows and columns. You load a file, and there it is. And the first thing you do, always, is look at it. How many rows? Which types? Anything missing?"
      points: ["df.head(): the first rows", "df.shape: how many", "df.dtypes: which types", "df.isna().sum(): what's missing"]
      code: |
        import pandas as pd
        df = pd.read_csv("orders.csv")
    - show: "Where becomes square brackets"
      say: "To keep only some rows, you ask a question in square brackets. It looks a bit odd at first. What happens is, the inside gives a true or false for each row, and you keep the trues. It's the same doorman as before."
      code: |
        pune = df[(df["city"] == "Pune") & (df["total"] > 300)]
    - show: "Group by is still group by"
      say: "Grouping even has the same name. Make piles by city, and then say what you'd like from each pile. How many, and how much."
      code: |
        df.groupby("city").agg(
            orders=("id", "count"),
            sales=("total", "sum"))
    - show: "Merge is a join"
      say: "And merge is a join. Which key, and which kind. Left, inner, the ones you know. And everything that could go wrong with a join can go wrong here. If a customer's in there twice, their orders double, and nobody tells you."
      code: |
        df.merge(customers, on="customer_id", how="left",
                 validate="many_to_one")
    - show: "Ask it to check for you"
      say: "But pandas can do one lovely thing. You can tell it what you expect. Many orders, one customer. And if that's not true, it stops and complains. I'd use that every time."
  recap:
    - show: "So which one should I use?"
      say: "If the data's in a database, let the database do the heavy lifting, and bring back a small result. Use pandas for files, for odd shapes, and for the last few steps."
    - show: "Do one you've already done"
      say: "To practise, take a SQL question that you've already solved, and do it again in pandas. You know what the answer should be, so you'll know when you're right."
---
## Why

pandas is where Python meets tables. It shines at files, quick exploration and steps that are awkward in SQL, such as reshaping or handing data to a chart.

```guess
q: "You merge 1,200 orders with a customer table and get 1,260 rows. What happened?"
options:
  - "60 orders were lost"
  - "Some customers are in the table twice, so their orders doubled"
  - "pandas rounded up"
answer: 1
why: "It's the same fan-out as with a SQL join. `validate=\"many_to_one\"` would have stopped it with an error."
```

## What

| SQL | pandas |
|---|---|
| `SELECT city, total` | `df[["city", "total"]]` |
| `WHERE total > 300` | `df[df["total"] > 300]` |
| `ORDER BY total DESC LIMIT 3` | `df.nlargest(3, "total")` |
| `GROUP BY city` + `sum` | `df.groupby("city")["total"].sum()` |
| `count(DISTINCT city)` | `df["city"].nunique()` |
| `LEFT JOIN c USING (customer_id)` | `df.merge(c, on="customer_id", how="left")` |
| `price * quantity AS total` | `df["total"] = df["price"] * df["quantity"]` |

Combine conditions with `&` and `|`, each in its own brackets.

## How

```python
import pandas as pd

orders = pd.read_csv("orders.csv", parse_dates=["ordered_at"])
print(orders.shape, orders.isna().sum())

paid = orders[orders["status"] == "paid"]

before = len(paid)
paid = paid.merge(customers, on="customer_id", how="left",
                  validate="many_to_one")
assert len(paid) == before          # no rows added or lost

report = (paid.groupby("city", dropna=False)
              .agg(orders=("id", "count"), sales=("total", "sum"))
              .sort_values("sales", ascending=False))
```

- `parse_dates` turns text into real timestamps.
- `validate` raises an error if a customer appears twice.
- `dropna=False` keeps the group with no city. By default pandas **drops** it, unlike SQL.

## Gotcha

`NaN` is pandas' usual missing value, and `NaN == NaN` is `False`, much like NULL. Use `.isna()`. Also, an integer column with a missing value becomes decimal (`5` turns into `5.0`), which can break a later match on ids.
