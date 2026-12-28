---
title: "Getting data: files, APIs and databases"
module: 2
minutes: 10
keyidea:
  - "Reading a file is a conversation about its **format**: encoding, separators, types and dates. State them."
  - "An **API** call can be slow, refuse you or return pages. Set a timeout, check the status and collect every page."
  - "Never build SQL by gluing text together. Pass **parameters**, and keep passwords out of the code."
code:
  - title: "get every page"
    prompt: |
      `fetch(page)` returns a dict like `{"items": [...], "total": 7}`. Write `fetch_all(fetch)`: collect the items of all pages, starting at page 1, until a page is empty. If the number of items doesn't match `total`, raise a `ValueError`.
    starter: |
      DATA = list(range(1, 8))
      def fetch(page):
          return {"items": DATA[(page - 1) * 3 : page * 3], "total": len(DATA)}

      def fetch_all(fetch):
          return fetch(1)["items"]

      print(fetch_all(fetch))
    solution: |
      DATA = list(range(1, 8))
      def fetch(page):
          return {"items": DATA[(page - 1) * 3 : page * 3], "total": len(DATA)}

      def fetch_all(fetch):
          items, page = [], 1
          while True:
              r = fetch(page)
              if not r["items"]:
                  break
              items += r["items"]
              page += 1
          if len(items) != r["total"]:
              raise ValueError(f"got {len(items)} of {r['total']} items")
          return items

      print(fetch_all(fetch))
    tests: |
      assert fetch_all(fetch) == [1, 2, 3, 4, 5, 6, 7], "All 7 items should come back, in order."
      def short(page): return {"items": [1, 2] if page == 1 else [], "total": 5}
      try:
          fetch_all(short); assert False, "Only 2 of 5 items arrived. That should raise a ValueError."
      except ValueError: pass
    hints:
      - "`while True:` and a `break` when `items` is empty."
      - "The last response also contains `total`, so you can compare after the loop."
reasoning:
  - kind: bug
    prompt: "A script loads \"all orders\" from an API and reports 100 orders, every single day. What is the likely cause?"
    choices:
      - text: "Business is unusually steady."
        why: "Exactly 100 every day is a machine's number, not a market's."
      - text: "The API returns 100 items per page, and the script reads only the first page."
        correct: true
        why: "Suspiciously round totals are a strong hint. Loop until there are no more pages, and compare with the total the API reports."
      - text: "The timeout is too short."
        why: "A timeout would raise an error, not return a neat 100."
    takeaway: "Whenever you fetch data, find out how you would know if some of it were missing."
video:
  why:
    - show: "The other half of the job"
      say: "In tutorials, the data's always sitting there, waiting for you, perfectly clean. In real life, it's in a file somebody emailed, or behind a web address, or in a database you haven't got the password for. Getting hold of it is half of the job."
  how:
    - show: "Files: tell it what to expect"
      say: "Let's start with files. Python will guess what each column is. And it guesses wrong about the things that matter. A pin code or phone number that starts with zero? It'll say, ah, a number, and throw away the zero. So tell it. This one's text. This one's a date."
      points: ["dtype: keep phone numbers as text", "parse_dates: real dates", "encoding: when names look strange"]
      code: |
        pd.read_csv("customers.csv", dtype={"phone": str})
    - show: "APIs: ask politely"
      say: "Next, an API. Remember the waiter? You send a request, you get an answer. But the waiter might be slow, or the kitchen might be closed. So say how long you're willing to wait, and always check what came back."
      code: |
        r = requests.get(url, params={"page": 1}, timeout=10)
        r.raise_for_status()
        rows = r.json()["items"]
    - show: "It only gave you page one"
      say: "And here's a mistake I'd love to save you from. You ask for the orders, you get a hundred, and you write your report. But there were four thousand. It only gave you the first page. So keep asking for the next one, until there isn't any."
      points: ["Page 1: 100 orders", "Page 2: 100 orders", "…until a page is empty", "Compare with the total"]
    - show: "Databases: leave a gap, fill it safely"
      say: "And databases. You write your query, and leave a small gap where the value goes. Then you hand the value over separately. Never glue it into the text yourself. Someone, one day, will type something nasty into that box, and your database will do as it's told."
    - show: "Where's the password?"
      say: "And the password. Not in the code. Please, not in the code. Code gets shared, it gets copied, it gets put online. Keep the password in the environment, and let your program ask for it."
  recap:
    - show: "Save what you got"
      say: "Before you clean anything, save exactly what you received, with today's date on it. Then you can start again without asking for it again. And if the numbers look odd next week, you can see what changed."
---
## Why

Analysis code is usually short. Getting the data in, complete and with the right types, is where most time and most silent errors go.

```guess
q: "A script that loads \"all orders\" from an API reports exactly 100 every day. What do you suspect?"
options:
  - "Business is steady"
  - "It reads only the first page"
  - "The API is broken"
answer: 1
why: "Suspiciously round numbers often mean a page size. Keep asking until a page is empty."
```

## What

| Source | Tool | Watch for |
|---|---|---|
| CSV | `pd.read_csv` | Lost leading zeros, encoding, separators |
| Excel | `pd.read_excel(sheet_name=...)` | Titles above the header row |
| JSON | `pd.json_normalize` | Nested records |
| API | `requests` | Timeouts, pages, rate limits |
| Database | `pd.read_sql` | Parameters, huge results |

## How

**Files**

```python
df = pd.read_csv("customers.csv",
                 dtype={"phone": str, "pincode": str},
                 parse_dates=["signup_date"])
```

**An API with pages**

```python
import os, requests

rows, page = [], 1
while True:
    r = requests.get("https://api.example.com/orders",
                     headers={"Authorization": f"Bearer {os.environ['API_KEY']}"},
                     params={"page": page}, timeout=10)
    r.raise_for_status()               # stop on 4xx or 5xx
    items = r.json()["items"]
    if not items:
        break
    rows += items
    page += 1
```

A `429` status means you're asking too fast. Wait, then try again.

**A database**

```python
import pandas as pd
from sqlalchemy import create_engine, text

engine = create_engine(os.environ["DATABASE_URL"])
query = text("SELECT * FROM orders WHERE city = :city")
df = pd.read_sql(query, engine, params={"city": city})
```

The `:city` placeholder sends the value separately from the query, so it can never be run as SQL. Filter and aggregate in the query, and fetch only what you need.

## Gotcha

`f"SELECT ... WHERE city = '{city}'"` works in every test. Then a customer lives in `Cox's Bazar`, and the quote ends the text early. In the hands of an attacker, the same gap can read or delete your tables.
