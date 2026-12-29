---
title: "A report that writes itself"
module: 3
minutes: 13
keyidea:
  - "Separate three jobs: **get** the data, **calculate**, **deliver**. Then you can test the middle one."
  - "A script must be able to run **twice** without doing damage."
  - "Take the date as an **input**. A script that only knows \"today\" can't repeat last week."
code:
  - title: "the middle room"
    prompt: |
      Write `report(this_week, last_week)`. Both are dicts: city → sales. Return text with one line per city, the largest **change** (up or down) first:

      `Pune: 460 (+15%)`

      - Round to whole percent, always with a sign: `+0%`.
      - A city that wasn't there last week (or had 0): `Goa: 90 (new)`.
      - A city that's missing this week counts as 0: `Agra: 0 (-100%)`.
      - New cities come at the end. Sort equal changes, and the new cities, by name.
    starter: |
      def report(this_week, last_week):
          lines = []
          for city, sales in this_week.items():
              lines.append(f"{city}: {sales}")
          return "\n".join(lines)

      print(report({"Pune": 460, "Mumbai": 380, "Goa": 90}, {"Pune": 400, "Mumbai": 400, "Agra": 50}))
    solution: |
      def report(this_week, last_week):
          known, new = [], []
          for city in sorted({*this_week, *last_week}):
              now, before = this_week.get(city, 0), last_week.get(city, 0)
              if before:
                  change = (now - before) / before
                  known.append((-abs(change), f"{city}: {now} ({change:+.0%})"))
              else:
                  new.append(f"{city}: {now} (new)")
          known.sort(key=lambda x: x[0])
          return "\n".join([line for _, line in known] + new)

      print(report({"Pune": 460, "Mumbai": 380, "Goa": 90}, {"Pune": 400, "Mumbai": 400, "Agra": 50}))
    tests: |
      r = report({"Pune": 460, "Mumbai": 380, "Goa": 90}, {"Pune": 400, "Mumbai": 400, "Agra": 50}).split("\n")
      assert "Pune: 460 (+15%)" in r, "Expected the line 'Pune: 460 (+15%)'."
      assert "Mumbai: 380 (-5%)" in r, "Expected the line 'Mumbai: 380 (-5%)'."
      assert "Goa: 90 (new)" in r, "Goa had no sales last week, so write (new). You can't divide by 0."
      assert "Agra: 0 (-100%)" in r, "Agra is missing this week. That's important news: 'Agra: 0 (-100%)'."
      assert r == ["Agra: 0 (-100%)", "Pune: 460 (+15%)", "Mumbai: 380 (-5%)", "Goa: 90 (new)"], "Sort by the size of the change, up or down, with new cities at the end."
      assert report({"B": 10, "A": 10}, {"A": 10, "B": 10}) == "A: 10 (+0%)\nB: 10 (+0%)", "Equal changes: sort by name, and write +0%."
      assert report({}, {}) == "", "No cities, empty text."
    hints:
      - "You need the cities of **both** weeks: `sorted({*this_week, *last_week})`."
      - "`f\"{change:+.0%}\"` turns 0.15 into `+15%`."
      - "If the cities are already in order by name, sorting by change keeps that order for ties."
reasoning:
  - kind: better
    prompt: "The report has arrived every Monday for a year. How do you notice that it has stopped?"
    choices:
      - text: "Somebody will complain."
        why: "Maybe after three weeks. Or everyone thinks someone else has asked."
      - text: "An independent check that expects a sign of life by 9:15 on Monday, and alerts you if none comes."
        correct: true
        why: "A script that isn't running can't report its own failure. Somebody else has to notice the silence."
      - text: "Read the log every day."
        why: "You'll do that for a week."
    takeaway: "Get, calculate, deliver. Repeatable, and loud when it fails."
video:
  why:
    - show: "You're on holiday"
      say: "It's Monday, nine o'clock. You're on a beach. And at home, the report arrives in everybody's inbox, just like every Monday. Nobody's noticed that you're away. Doesn't that sound nice? But first, let's think about everything that could go wrong while you're swimming."
  how:
    - show: "Three rooms"
      say: "Build it like a small kitchen with three rooms. In the first, the ingredients arrive. In the second, you cook. From the third, it goes to the table. If you do everything in one room, you can't taste anything without setting the whole place on fire."
      points: ["get(week): the data", "calculate(rows): the numbers", "deliver(text): send it"]
    - show: "Which week?"
      say: "Next, don't let it ask, what's today? Tell it which week. If it fails on Monday, and you repair it on Wednesday, you can say, please do last week again. If it only knows today, you can't."
      code: |
        python report.py --week 2026-W09
    - show: "What if it runs twice?"
      say: "And it will run twice. The computer restarts, somebody clicks again. So think. Would the boss get two emails? Would the rows be in the table twice? Replace the week, don't add to it. Then it doesn't matter how often it runs."
    - show: "Shout for help"
      say: "And if it breaks, it has to tell you. An error in a log file that nobody opens is just a diary. Send yourself a message. And the funny thing is, also notice when nothing arrives. A dead script doesn't send a complaint."
  recap:
    - show: "Do it by hand three times"
      say: "Don't automate it on the first day. Do it by hand three times. By then you'll know what the exceptions are. Then you write them down, in Python."
---
## Why

A weekly report takes two hours by hand and is slightly different each time. A script does it in seconds. But only if it copes with missing data, repeated runs and failures.

```guess
q: "The script adds the week's totals to a table. It crashed after that, and someone starts it again. What's in the table?"
options:
  - "One entry per city, as always"
  - "Every city twice"
  - "Nothing"
answer: 1
why: "Adding isn't repeatable. Delete the week first and insert it in the same transaction, or use an upsert."
```

## What

```python
import argparse, sys

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--week", required=True, help="for example 2026-W09")
    p.add_argument("--dry-run", action="store_true", help="show it, don't send it")
    args = p.parse_args()

    rows = get(args.week)
    check(rows)                       # stop if something looks wrong
    text = write_report(calculate(rows))
    print(text) if args.dry_run else deliver(text)

if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        alert(f"Weekly report failed: {e}")
        sys.exit(1)
```

## How

| Where it runs | Good for |
|---|---|
| Your laptop | Trying it out. It sleeps when you sleep |
| `cron` on a server | Simple schedules |
| GitHub Actions with a schedule | Small jobs without a server. May start late |
| An orchestrator such as Airflow | Many jobs that depend on each other |

Checklist before you go on holiday:

1. Fixed library versions, keys in environment variables.
2. A clear time zone. Servers often run on UTC: 9:00 in India is 3:30 UTC.
3. A message if it fails, and one if it **doesn't run**.
4. A colleague who knows where it is.

## Gotcha

A good report starts with the conclusion, not with the table. "Sales up 8%, almost all from Pune" is useful. Forty rows in an attachment are homework.
