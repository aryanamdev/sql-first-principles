---
title: "Topological sort: what comes first?"
module: 4
minutes: 10
keyidea:
  - "With \"A before B\" rules, look for an order that **breaks none of them**."
  - "Take whatever has **no open requirements**, cross it off, and repeat."
  - "If something is left over, there's a **circle**, and no order exists."
code:
  - title: "plan the project"
    prompt: |
      `tasks` is a dict: name → `(duration, [what must be finished before])`. Write

      - `rounds(tasks)`: a list of rounds. Each one is a sorted list of all the tasks that can start then. Raise a `ValueError` if there's a circle.
      - `total_time(tasks)`: how long the project takes at least, if as many as you like work at the same time.
    starter: |
      tasks = {
          "design":  (3, []),
          "server":  (5, ["design"]),
          "website": (4, ["design"]),
          "texts":   (1, []),
          "launch":  (1, ["server", "website", "texts"]),
      }

      def rounds(tasks):
          return [sorted(tasks)]

      def total_time(tasks):
          return sum(d for d, _ in tasks.values())      # if you were alone

      print(rounds(tasks))
      print(total_time(tasks))
    solution: |
      tasks = {
          "design":  (3, []),
          "server":  (5, ["design"]),
          "website": (4, ["design"]),
          "texts":   (1, []),
          "launch":  (1, ["server", "website", "texts"]),
      }

      def rounds(tasks):
          done, result = set(), []
          while len(done) < len(tasks):
              free = sorted(t for t, (_, needs) in tasks.items() if t not in done and done.issuperset(needs))
              if not free:
                  raise ValueError(f"Circle among: {sorted(set(tasks) - done)}")
              result.append(free)
              done.update(free)
          return result

      def total_time(tasks):
          end = {}
          for group in rounds(tasks):
              for t in group:
                  duration, needs = tasks[t]
                  end[t] = duration + max((end[n] for n in needs), default=0)
          return max(end.values(), default=0)

      print(rounds(tasks))
      print(total_time(tasks))
    tests: |
      assert rounds(tasks) == [["design", "texts"], ["server", "website"], ["launch"]], "Expected three rounds: design and texts, then server and website, then launch."
      assert total_time(tasks) == 9, "design 3 + server 5 + launch 1 = 9. The other tasks fit in alongside."
      assert rounds({}) == [] and total_time({}) == 0, "Without tasks: no rounds and 0 time."
      try: rounds({"address": (1, ["flat"]), "flat": (1, ["account"]), "account": (1, ["address"]), "tea": (1, [])}); ok = False
      except ValueError: ok = True
      assert ok, "Address, flat and account wait for each other. That's a circle: raise a ValueError."
      chain = {str(i): (2, [str(i - 1)] if i else []) for i in range(10)}
      assert len(rounds(chain)) == 10 and total_time(chain) == 20, "A chain of 10 tasks needs 10 rounds and 20 units of time."
      assert total_time({"a": (10, []), "b": (1, []), "c": (1, ["b"])}) == 10, "A long task without followers can decide the total time, too."
    hints:
      - "In each round: everything that isn't done yet, and whose requirements are all done."
      - "If no task is free although some are left, there's a circle."
      - "The end of a task = its duration + the latest end of what it needs."
reasoning:
  - kind: frame
    prompt: "The project takes 9 weeks: design 3, server 5, launch 1. The website takes 4 weeks, in parallel with the server. Someone offers to finish the website in 2. What do you say?"
    choices:
      - text: "\"Great, then it takes 7 weeks!\""
        why: "The website is waiting for the server at the end anyway."
      - text: "\"Thanks, but could you help with the server instead?\""
        correct: true
        why: "Design, server and launch form the critical path. Only shortening something there brings the launch forward."
      - text: "\"Then let's add another feature to the website.\""
        why: "Possible, but it doesn't answer the question of time."
    takeaway: "Do what isn't waiting for anything, and see who's free afterwards."
video:
  why:
    - show: "Socks before shoes"
      say: "In the morning, you put on your socks, then your shoes. Your shirt before your jacket. But socks or shirt first? Doesn't matter. So there isn't one right order. There are many. But some are wrong. Shoes before socks, for example. You've been solving this problem since you were three years old."
  how:
    - show: "What can I do right now?"
      say: "How do you do it? You look, what can I do right now? What isn't waiting for anything? Socks. Shirt. Then you do one of them. And now the shoes are free. Look again. What's free now? And so on, until you're dressed."
      points: ["Count for each: what is it waiting for?", "0 open: do it", "Then the others wait for one less"]
    - show: "When nobody can start"
      say: "But sometimes it gets stuck. The office says, without an address, no account. And the bank says, without an account, no flat. And without a flat, you've got no address. Everybody's waiting for somebody. Then something's left over in the end, and nothing's free. That's a circle. And that's not a bug in your program. It's a very important message."
    - show: "Side by side"
      say: "And you get something else for free. Everything that's free at the same moment can be done at the same time. Socks and shirt, if you had four hands. So you see how many rounds you need at least, however many people help you."
      points: ["Round 1: socks, shirt", "Round 2: shoes, jacket", "Rounds = the longest chain"]
  recap:
    - show: "It's everywhere"
      say: "Once you've seen it, it's everywhere. Which package gets installed first. Which cell in the spreadsheet's calculated first. Which courses you take first. Even the lessons on this site."
---
## Why

Installing packages, building software, calculating spreadsheets, running data pipelines, planning a degree: something always has to be finished before something else can begin.

```guess
q: "After sorting 8 tasks, 3 are left over, and each of them is still waiting. What does that mean?"
options:
  - "The program is too slow"
  - "These 3 contain a circle, or depend on one"
  - "They're optional"
answer: 1
why: "If there were no circle, at least one of them would have no open requirement and could be done. Report the names, so that someone can fix it."
```

## What

**Kahn's algorithm:**

```python
from collections import deque

def order(before):                 # before: task → list of what it needs
    open_needs = {t: len(needs) for t, needs in before.items()}
    unlocks = {t: [] for t in before}
    for t, needs in before.items():
        for n in needs:
            unlocks[n].append(t)

    free = deque(t for t, n in open_needs.items() if n == 0)
    done = []
    while free:
        t = free.popleft()
        done.append(t)
        for u in unlocks[t]:
            open_needs[u] -= 1
            if open_needs[u] == 0:
                free.append(u)
    return done if len(done) == len(before) else None      # None: circle
```

Each task and each rule is looked at once: `O(tasks + rules)`.

A graph with directions and without circles is called a **DAG** (directed acyclic graph).

## How

- **In rounds:** take out all the free ones at once. That gives you groups that can run at the same time.
- **With durations:** the earliest end of a task = its duration + the latest end of what it needs. The longest chain is the **critical path**. Only shortening something on it makes the project shorter.
- **A fixed order:** use a heap instead of the queue. Then the result is the same on every run, which makes testing easier.
- Python has it built in: `graphlib.TopologicalSorter`.

## Gotcha

There's usually more than one correct order. So don't test for one particular list, but whether every rule is kept.
