---
title: "Automating the boring parts"
module: 3
minutes: 10
keyidea:
  - "Split a report script into **load, transform, output**. Each part can be tested on its own."
  - "A scheduled script must be **safe to run twice**, and must **fail loudly** when something looks wrong."
  - "Chart in code with clear labels and the finding as the title, and save the file with its date."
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
    ax = report["sales"].plot.barh(color="#5b2bd0")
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
