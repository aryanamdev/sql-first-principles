---
title: "Automating the boring parts"
module: 3
minutes: 10
keyidea:
  - "Split a report script into **load, transform, output**. Each part can be tested on its own."
  - "A scheduled script must be **safe to run twice**, and must **fail loudly** when something looks wrong."
  - "Chart in code with clear labels and the finding as the title, and save the file with its date."
code:
  - title: "a guard at the door"
    prompt: |
      Write `check(rows, last_week)`. It returns `"ok"`, or raises a `ValueError` with a helpful message if there are no rows, if there are fewer than half as many as last week, or if a row has a negative `total`.
    starter: |
      def check(rows, last_week):
          return "ok"

      print(check([{"total": 420}, {"total": 380}], last_week=3))
    solution: |
      def check(rows, last_week):
          if not rows:
              raise ValueError("No orders this week")
          if len(rows) < last_week / 2:
              raise ValueError(f"Only {len(rows)} rows, last week {last_week}")
          if any(r["total"] < 0 for r in rows):
              raise ValueError("Negative total found")
          return "ok"

      print(check([{"total": 420}, {"total": 380}], last_week=3))
    tests: |
      def fails(rows, last):
          try: check(rows, last)
          except ValueError as e: return len(str(e)) > 5
          return False
      assert check([{"total": 1}] * 5, 10) == "ok", "Exactly half as many is still fine."
      assert fails([], 10), "No rows should raise a ValueError with a message."
      assert fails([{"total": 1}] * 4, 10), "4 rows after 10 last week is fewer than half."
      assert fails([{"total": 1}, {"total": -5}], 2), "A negative total should raise a ValueError."
    hints:
      - "Check for empty first: `if not rows:`."
      - "`any(r[\"total\"] < 0 for r in rows)` finds a negative one."
reasoning:
  - kind: better
    prompt: "Your weekly script appends each week's summary to one big CSV. It crashed after writing but before sending the email, so you ran it again. What is the best design?"
    choices:
      - text: "Append, and remember to delete duplicates by hand."
        why: "One day you'll forget, and totals will double."
      - text: "Write one file per week, named after the week, replacing it if it exists."
        correct: true
        why: "A second run gives the same result. You can rerun any week safely, and read all the files together when you need the history."
      - text: "Never rerun after a crash."
        why: "Crashes happen. A script that can't be rerun turns every one into manual repair."
    takeaway: "Build it so that the answer to \"can I just run it again?\" is always yes."
video:
  why:
    - show: "The Monday report writes itself"
      say: "It's Monday, nine o'clock. The report's already in everyone's inbox. You're still in bed. Nobody knows. That's the dream, and it's about thirty lines away."
    - show: "The danger is silence"
      say: "But there's a way this goes wrong. The file's empty one week. Your script doesn't mind. It works out that sales were zero, makes a nice chart of nothing, and sends it to the whole company. With your name on it."
  how:
    - show: "Three rooms"
      say: "So we build it in three rooms. In the first, you load the data. In the second, you do the thinking. In the third, you make the chart and save it. If something breaks, you know which room to walk into."
      points: ["Load: get the data", "Transform: do the maths", "Output: chart and file"]
      code: |
        orders = load(week)
        report = summarise(orders)
        save(report, week)
    - show: "Stop at the door"
      say: "And at the door between the rooms, put a guard. Is it empty? Stop. Are there half as many rows as last week? Stop. It's much better to send nothing, than to send nonsense."
      points: ["No rows: stop", "Far fewer than usual: stop", "Dates outside the week: stop"]
      code: |
        if len(orders) == 0:
            raise ValueError("No orders for this week")
    - show: "What if it runs twice?"
      say: "It'll happen. You'll run it by hand, and then the schedule will run it again. So make sure twice does no harm. Save to a file named after the week. The second run just writes over the first. If you'd added rows to the bottom of a sheet, now you'd have two of everything."
    - show: "Draw it once, properly"
      say: "For the chart, matplotlib is the old reliable. It looks plain to begin with, but it only takes four lines to make it decent. A title that says what happened, a label with the unit, and save it. You'll never have to touch it again."
      code: |
        ax = report["sales"].sort_values().plot.barh()
        ax.set_title("Pune led again, up 8%")
        ax.set_xlabel("Sales (₹ lakh)")
    - show: "Let it tell you"
      say: "And ask it to tell you when it's failed. A message, an email, anything. A script that's broken without telling anyone is worse than no script."
  recap:
    - show: "Do it by hand first"
      say: "Don't automate something you've never done by hand. Do it properly, three times. By the third time, you'll know where the surprises are."
    - show: "Then go back to bed"
      say: "And then go and automate one thing this week. Just one. It's a wonderful feeling."
---
## Why

A report done by hand costs hours each week and changes slightly each time. A script is faster and repeatable. But nobody watches it, so it has to notice problems itself.

```guess
q: "Your weekly report script finds an empty file. What should it do?"
options:
  - "Send a report with zeros"
  - "Stop and tell you"
  - "Send last week's report again"
answer: 1
why: "A report full of zeros looks like a disaster in the business. A loud failure is much better than quiet nonsense."
```

## What

A dependable script has:

- **Three parts:** load, transform, output.
- **Checks** between them that stop the run.
- **Idempotence:** running it twice gives the same result as once.
- **A schedule** (cron, Windows Task Scheduler or a cloud scheduler) and **an alert** on failure.

## How

```python
from pathlib import Path
import pandas as pd
import matplotlib.pyplot as plt

def load(path):
    return pd.read_csv(path, parse_dates=["ordered_at"])

def check(df, last_week_rows):
    if df.empty:
        raise ValueError("No orders this week")
    if len(df) < 0.5 * last_week_rows:
        raise ValueError(f"Only {len(df)} rows, expected about {last_week_rows}")

def summarise(df):
    return (df[df["status"] == "paid"]
              .groupby("city").agg(sales=("total", "sum"))
              .sort_values("sales"))

def save(report, week):
    out = Path("reports"); out.mkdir(exist_ok=True)
    report.to_csv(out / f"sales-{week}.csv")
    ax = report["sales"].plot.barh(color="#0f766e")
    top = report.index[-1]
    ax.set_title(f"{top} led sales in {week}")
    ax.set_xlabel("Sales (₹)"); ax.set_ylabel("")
    plt.tight_layout(); plt.savefig(out / f"sales-{week}.png", dpi=150)
    plt.close()
```

`summarise` takes a table and returns a table, so you can test it with five rows typed by hand.

Run it at 07:30 every Monday with cron: `30 7 * * 1`. Check which time zone the machine uses.

## Gotcha

"It works on my laptop" often means a file path or a library version that exists only there. Use paths relative to the script, and list exact versions in `requirements.txt`.
