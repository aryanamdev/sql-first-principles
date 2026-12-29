---
title: "Asking a database from Python"
module: 2
minutes: 12
keyidea:
  - "Pass values as **parameters**, never glue them into the SQL text."
  - "Let the **database** filter and add up, and fetch only the result."
  - "A connection is borrowed: use `with`, commit changes, close it."
code:
  - title: "the safe way to ask"
    prompt: |
      A real SQLite database is running in your browser. `db.execute(sql, params)` fills each `?` safely. Write:

      - `orders_of(city)`: a list with the ids of that city's orders, by id. Use a parameter.
      - `sorted_by(column)`: all ids, sorted by `column`. Parameters don't work for column names, so allow only `"id"` and `"total"`, and raise a `ValueError` for everything else.
      - `sales_per_city()`: a dict city → sum of the totals. Let the **database** add up.
    starter: |
      import sqlite3
      db = sqlite3.connect(":memory:")        # a real database, inside your browser
      db.execute("CREATE TABLE orders (id INTEGER, city TEXT, total INTEGER)")
      db.executemany("INSERT INTO orders VALUES (?, ?, ?)",
                     [(1, "Pune", 420), (2, "Mumbai", 380), (3, "Pune", 510), (4, "Cox's Bazar", 90)])

      def orders_of(city):
          sql = f"SELECT id FROM orders WHERE city = '{city}' ORDER BY id"
          return [row[0] for row in db.execute(sql)]

      def sorted_by(column):
          return [row[0] for row in db.execute(f"SELECT id FROM orders ORDER BY {column}")]

      def sales_per_city():
          return {}

      print(orders_of("Pune"))
      print(orders_of("x' OR '1'='1"))      # everybody's orders!
    solution: |
      import sqlite3
      db = sqlite3.connect(":memory:")        # a real database, inside your browser
      db.execute("CREATE TABLE orders (id INTEGER, city TEXT, total INTEGER)")
      db.executemany("INSERT INTO orders VALUES (?, ?, ?)",
                     [(1, "Pune", 420), (2, "Mumbai", 380), (3, "Pune", 510), (4, "Cox's Bazar", 90)])

      def orders_of(city):
          sql = "SELECT id FROM orders WHERE city = ? ORDER BY id"
          return [row[0] for row in db.execute(sql, (city,))]

      def sorted_by(column):
          if column not in ("id", "total"):
              raise ValueError(f"Can't sort by {column}")
          return [row[0] for row in db.execute(f"SELECT id FROM orders ORDER BY {column}")]

      def sales_per_city():
          return dict(db.execute("SELECT city, sum(total) FROM orders GROUP BY city"))

      print(orders_of("Pune"))
      print(orders_of("x' OR '1'='1"))      # nobody lives there
      print(sales_per_city())
    tests: |
      assert orders_of("Pune") == [1, 3], "Pune has the orders 1 and 3."
      assert orders_of("x' OR '1'='1") == [], "The attack still works. Write ? in the SQL and pass the city as a parameter."
      try: r = orders_of("Cox's Bazar")
      except Exception: r = None
      assert r == [4], "A city with an apostrophe should simply work. With a parameter, it does."
      assert sorted_by("total") == [4, 2, 1, 3], "Sorted by total: 4, 2, 1, 3."
      try: sorted_by("city"); ok = False
      except ValueError: ok = True
      assert ok, "Only id and total are allowed. Raise a ValueError for any other column."
      seen = []
      db.set_trace_callback(seen.append)
      r = sales_per_city()
      db.set_trace_callback(None)
      assert r == {"Pune": 930, "Mumbai": 380, "Cox's Bazar": 90}, "Expected Pune 930, Mumbai 380 and Cox's Bazar 90."
      assert any("group by" in q.lower() for q in seen), "Right result, but let the database add up, with GROUP BY."
    hints:
      - "`db.execute(\"... WHERE city = ?\", (city,))`. The comma makes it a tuple with one element."
      - "For the column: `if column not in (\"id\", \"total\"): raise ValueError(...)`."
      - "`dict(rows)` turns rows with two columns into a dict."
reasoning:
  - kind: tool
    prompt: "A script loads all 3 million orders each hour in order to email the number of today's orders. What do you change?"
    choices:
      - text: "Run it on a larger computer."
        why: "It would still move 3 million rows for a single number."
      - text: "`SELECT count(*) ... WHERE ordered_at >= today`, with an index on the date."
        correct: true
        why: "One number travels over the network, and the database only looks at today's orders."
      - text: "Run it once a day."
        why: "Less often, but just as wasteful, and now it's out of date."
    takeaway: "Send the question to the data, not the data to the question."
video:
  why:
    - show: "Don't carry the library home"
      say: "You want to know how many books in the library are about cooking. Do you carry every single book home, and count them on the kitchen table? You ask the librarian. She's got a catalogue. It takes her ten seconds. That's the database. It's sitting right next to the data."
  how:
    - show: "Ask for the answer"
      say: "And yet I see this every week. Select everything, two million rows, over the network, into pandas, and then a sum. It takes four minutes. The database could've sent you one number. So let it do the heavy lifting, and bring home the result."
      points: ["Slow: SELECT *, then sum in Python", "Fast: SELECT city, sum(total) … GROUP BY city"]
    - show: "A gap in the form"
      say: "Now, how do you put a value into the question? Imagine a printed form with a gap. The form's fixed. You only fill in the gap. That's a parameter. The database gets the form and the value separately, so the value can never turn into part of the question."
      code: |
        cur.execute("SELECT * FROM orders WHERE city = %s", (city,))
    - show: "What if you glue it?"
      say: "And if you glue the text together yourself? Then somebody types a city called Pune, quote, or one equals one. And your question's now a different question. It returns everybody's orders. It's the oldest trick in the book, and it still works, because people still glue."
    - show: "Hand it back"
      say: "And a connection's like a library card with only twenty copies. Take it, use it, give it back. If your scripts keep them, then the twenty first person's standing outside."
  recap:
    - show: "SQL and Python are friends"
      say: "So it isn't SQL or Python. SQL fetches and adds up. Python takes the small result, and makes a chart, or an email, or a decision. Each does what it's good at."
---
## Why

Most company data lives in a database. A script that asks for exactly what it needs is quick and safe. One that downloads everything is slow, and one that glues text together can be attacked.

```guess
q: "You need sales per city from 5 million orders. What's the best split of the work?"
options:
  - "`SELECT *`, then `groupby` in pandas"
  - "`GROUP BY` in SQL, then make the chart in Python"
  - "Everything in Python, because it's more flexible"
answer: 1
why: "The database sends 40 rows instead of 5 million. It has indexes and memory for exactly this."
```

## What

```python
import os, psycopg

with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
    rows = conn.execute(
        """SELECT city, count(*) AS orders, sum(total) AS sales
           FROM orders
           WHERE ordered_at >= %s AND ordered_at < %s
           GROUP BY city""",
        (start, end),
    ).fetchall()
```

- `%s` marks a **parameter** here. It isn't text formatting. SQLite uses `?`.
- The `with` block commits if everything went well, rolls back after an error, and closes the connection.
- With pandas: `pd.read_sql(query, engine, params=...)`, where `engine` comes from SQLAlchemy.

## How

| Situation | Do |
|---|---|
| A list of ids | `WHERE id = ANY(%s)` with a list in Postgres |
| Many rows to insert | `executemany`, or `COPY` for very many |
| Result too large for memory | Fetch in portions: `fetchmany(10_000)` |
| Table or column name from outside | Parameters don't work there: check it against a fixed list |
| Only analysing | A user with read-only rights |

## Gotcha

`f"... WHERE city = '{city}'"` works in every test, until somebody lives in a place with an apostrophe, or wants to steal your data. Get used to parameters even in small private scripts, because small scripts grow.
