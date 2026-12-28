---
title: "Dashboards people open twice"
module: 1
minutes: 9
keyidea:
  - "A dashboard serves **one audience making one repeated decision**. If you can't name both, don't build it."
  - "Put the answer at the top, the breakdown below, the detail last, and give every number something to compare with."
  - "Write the **definition, source and last update** on the page. Trust is lost once and won back slowly."
reasoning:
  - kind: frame
    prompt: "The head of operations says: \"Build me a dashboard with everything about deliveries.\" What is the best first step?"
    choices:
      - text: "Connect every delivery table, and let her filter."
        why: "She gets a search problem instead of an answer."
      - text: "Ask what she decides regularly and what she'd check first on a bad day, then sketch a page with those few numbers."
        correct: true
        why: "You find the decision, and the sketch makes disagreement cheap: it's easier to correct a drawing than a finished dashboard."
      - text: "Copy the layout of a famous company's dashboard."
        why: "Their decisions aren't hers."
    takeaway: "A dashboard is for a decision. Find the decision before the data."
video:
  why:
    - show: "The dashboard nobody opened"
      say: "Someone spends three weeks on a dashboard. Twenty four charts, filters for everything. Launch day, everybody claps. A month later you check, and it's had two visitors. One of them was the person who made it."
    - show: "Built for everyone"
      say: "What went wrong? It was built for everyone. So it was right for nobody. Compare it with a car. Speed, fuel, a few warning lights. It doesn't show you the pressure in every pipe, and you glance at it a hundred times a day."
  how:
    - show: "Who opens it, and what do they do next?"
      say: "So ask two questions before you draw anything. Who'll open this? And what will they do after they've looked at it? A store manager, at nine in the morning, deciding how many riders to call in. Now you know precisely what belongs there."
      points: ["Who: store manager", "When: 9 every morning", "Decides: how many riders to call", "So show: today's expected orders"]
    - show: "The answer comes first"
      say: "Put the most important number at the top left, because that's where people look first. Under it, the breakdown that explains it. The details go right at the bottom, for the curious. Like a newspaper."
    - show: "Compared to what?"
      say: "And never leave a number alone. Four hundred and twelve orders. Is that good? Nobody knows. Four hundred and twelve, which is eight percent more than last Monday. Now it means something."
      points: ["412 orders", "vs last Monday: +8%", "vs target: 95%"]
    - show: "Write down what it means"
      say: "Then put the boring things on the page. What counts as an order. Where it came from. When it was last updated. The first time somebody finds two different numbers in the same company, they'll stop trusting both."
  recap:
    - show: "Which tool?"
      say: "People worry a lot about the tool. Power BI, Looker Studio, Tableau. Learn one, whichever your company uses, and the others will feel familiar in a week. Choosing what to leave out is the difficult part, and no tool does that for you."
    - show: "Come back in a month"
      say: "A month after you launch it, ask who still uses it, and what they'd remove. Be brave, and remove it."
---
## Why

Most dashboards die within weeks. They were built around the data that was available instead of a decision someone makes. A dashboard earns its place when someone does something different because of it.

```guess
q: "A dashboard has 24 charts and hardly any visitors. What was probably missing?"
options:
  - "More filters"
  - "One clear reader with one repeated decision"
  - "Nicer colours"
answer: 1
why: "A page for everybody helps nobody. Compare a car: a few numbers, looked at a hundred times a day."
```

## What

A **dashboard** is a page for a decision that repeats. If the question is asked once, write a memo. If someone needs to explore, give them a query or a pivot.

```
+--------------------------------------------+
|  Orders today 412   +8% vs last Monday     |  the answer
+----------------------+---------------------+
|  By hour (line)      |  By area (bars)     |  why
+----------------------+---------------------+
|  Late orders right now (table)             |  what to act on
+--------------------------------------------+
|  Order = paid, not cancelled. Updated 09:05|  can I trust it
+--------------------------------------------+
```

## How

1. **Write the sentence:** "(Person) looks at this every (time) to decide (action)."
2. **List the 3 to 5 numbers** that decision needs. Stop there.
3. **Give each a comparison:** last week, a target or a normal range.
4. **Sketch on paper** and show it to that person before you build.
5. **Add definitions, source and update time.**
6. **Build it in the company's BI tool.** Power BI is common where Microsoft 365 is used, and Looker Studio is free and connects easily to Google data. In either: connect, model the relationships, define each metric **once** as a measure, then draw.
7. **Review usage after a month** and delete what nobody uses.

## Gotcha

Filters multiply mistakes. With 6 filters of 5 options each, there are over 15,000 views, and you have checked perhaps three. Offer the one or two filters people truly need, and show clearly which are active.
