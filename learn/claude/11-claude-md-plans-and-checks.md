---
title: "CLAUDE.md, plans and checks"
module: 3
minutes: 11
keyidea:
  - "`CLAUDE.md` holds what the agent **can't see from the code**: commands, conventions, traps. Keep it short."
  - "Plan first when the change is large or unclear. For small ones, just do it."
  - "Every project needs **one command** that says \"good\" or \"not good\". Give it to the agent."
labs:
  - title: "a CLAUDE.md for your project"
    prompt: |
      Write a `CLAUDE.md` for a project you know, or an imaginary one. At most 12 lines, and only what can't be seen in the code.
    starter: |
      # My project

      Write good code. Be careful.
    solution: |
      # Library app

      - Check everything: `npm run check` (types, lint, tests). Run it before you say you're done.
      - Tests need the database: start it with `docker compose up -d db`.
      - Dates are stored in UTC and shown in India time. Use `formatDate()`, never `toLocaleString()`.
      - Don't edit files in `generated/`. Change the schema and run `npm run codegen`.
      - New pages: follow the structure of `pages/loans.tsx`.
    weak: |
      Thanks! I'll write good code and be careful.

      (It then ran the wrong test command and edited a generated file, because nothing told it otherwise.)
    strong: |
      Understood. Before I finish, I'll run your check command, and I'll stay away from the files you listed.

      I noticed one thing: the README names a different test command. Which one is right?
    checks:
      - label: "Gives a command to run"
        test: "`[^`]*(test|check|build|run|make|npm|pytest|lint|start)[^`]*`"
      - label: "Has a rule with a reason or an alternative"
        test: "(because|instead|never|don.t|do not|always|must)"
      - label: "Names a file or folder"
        test: "`?[\\w.-]+/[\\w./-]*`?|`[\\w-]+\\.(py|ts|tsx|js|md|sql|json|java|go)`"
      - label: "Avoids empty advice such as \"write good code\""
        test: "^(?![\\s\\S]*(good code|clean code|be careful|best practices|high quality))"
      - label: "Is short: at most 12 lines"
        test: "^(?:[^\\n]*(?:\\n|$)){1,12}$"
reasoning:
  - kind: better
    prompt: "Your `CLAUDE.md` has 400 lines, and the agent often ignores the rule about money in paise. What do you do?"
    choices:
      - text: "Write the rule in capital letters."
        why: "It would still be one voice among 400."
      - text: "Delete everything it does right anyway, move procedures into skills, and add an automatic check for the money rule."
        correct: true
        why: "Fewer lines get more attention. And a rule that really matters should be enforced, not only mentioned."
      - text: "Add the rule at the bottom, too."
        why: "Now there are 401 lines."
    takeaway: "Write down what the code can't say, and enforce what must never go wrong."
video:
  why:
    - show: "The note on the fridge"
      say: "You're going on holiday, and a friend's looking after your flat. You don't write him a book. You write a note. The hot tap's the one on the right. The neighbour's cat isn't ours. Bins on Tuesday. Only the things he couldn't have known."
  how:
    - show: "Only what it can't see"
      say: "That's what CLAUDE dot M D is. A note on the fridge, for the agent. It can see for itself that you're using Python. It can't see that the tests need the database started first, or that nobody must touch the old folder."
      points: ["How to run the tests", "Rules you can't see in the code", "Traps: \"never edit /legacy\"", "Not: \"write clean code\""]
    - show: "Every line has to earn its place"
      say: "It's read at the beginning of every session. So each line costs attention, every time. If you took a line out, would anything go wrong? No? Then take it out. Two hundred lines is already a lot."
    - show: "Learn from mistakes"
      say: "How do you know what to write? Wait for a mistake. It used the wrong test command. Good, now you've got line one. If the same thing goes wrong twice, it belongs in the note."
    - show: "When to plan"
      say: "And for something big, ask for a plan first. Which files, in which order, what could go wrong? Read it, and argue with it. That's the cheapest moment to notice that you both meant something different."
      points: ["Small and clear: just do it", "Large or unclear: plan first", "Read the plan, change it, go"]
    - show: "One command"
      say: "And if you do only one thing for your project, do this. Make a single command that says good, or not good. Tests, types, style, all in one. It's good for you, it's good for your colleagues, and the agent can use it a hundred times a day."
  recap:
    - show: "Write yours tonight"
      say: "So write yours tonight. Five lines. The command, the rule, the trap. And tomorrow, add the thing that annoyed you."
---
## Why

An agent reads the code, but not your team's habits: which command runs the tests, why that odd function exists, what must never be touched. Without that, it guesses, and you correct the same things every day.

```guess
q: "Which line belongs in `CLAUDE.md`?"
options:
  - "\"Write clean, readable code\""
  - "\"This project uses Python\""
  - "\"Run tests with `make test`. Plain `pytest` fails because the database must be started first\""
answer: 2
why: "It prevents a real mistake, and the code doesn't show it. The first line changes nothing, and the second is visible at a glance."
```

## What

```markdown
# Shop backend

- Check everything: `make check` (types, style, tests). Run it before you say you're done.
- One test: `make test T=tests/test_cart.py`
- Money is stored in paise, as integers. Never use floats.
- `legacy/` is used by the warehouse. Don't edit it.
- New endpoints: copy the structure of `api/orders.py`.
```

- It's read at the start of every session. `/init` writes a first draft from your project. Then **delete** most of it.
- Anthropic's guide recommends staying under 200 lines.
- If your repository already has an `AGENTS.md` for other tools, Claude Code can read that.
- Longer procedures belong in **skills**, which load only when needed.

## How

**Explore, plan, build, check**

1. *Explore:* "How are refunds stored, and who reads that table? Don't change anything."
2. *Plan:* "Propose a plan for partial refunds. Which files, which risks?" Discuss it.
3. *Build:* one step at a time, a commit after each.
4. *Check:* `make check`, then your own review.

## Gotcha

`CLAUDE.md` is advice, not a barrier. The agent usually follows it, but not with certainty. If something must **never** happen, use permission rules or hooks.
