---
title: Version control, tests and shipping
module: 5
minutes: 8
keyidea:
  - '**Version control (git)** records every change: who, what, when and why. You can always go back.'
  - '**Tests** are code that checks code. They catch breakage the moment it happens, not when a customer finds it.'
  - '**CI/CD** runs the tests on every change and ships automatically when they pass. Small, frequent releases are safer than big rare ones.'
reasoning:
  - kind: better
    prompt: |
      Team A ships one huge release every three months. Team B ships small changes several times a day, each one tested automatically. A bug slips into production. Which team usually fixes it faster?
    choices:
      - text: "Team A: fewer releases mean fewer chances for bugs."
        why: Fewer releases mean each one contains hundreds of changes. When something breaks, finding which change caused it is slow and risky.
      - text: "Team B: each release is tiny, so the cause is obvious and rolling back is easy."
        correct: true
        why: |
          If only 20 lines changed since the last good version, the bug is in those 20 lines. Undo them and you're safe again in minutes. This is why most strong engineering teams ship small and often.
      - text: "Neither: bugs take the same time to fix no matter how you ship."
        why: The time to *find* the bug depends a lot on how much changed at once.
    takeaway: |
      Small changes are easier to understand, test, review and undo. That's most of what good engineering process is about.
video:
  why:
    - show: "Saving your game"
      say: "Before a big fight in a video game, what do you do? You save. If it goes badly, you go back. Now imagine working for years without a save button. That's writing software without version control."
    - show: "Changing software while people use it"
      say: "Software is changed constantly, by many people, while real customers use it. Without discipline, every change risks breaking something that worked yesterday."
  how:
    - show: "Git remembers everything"
      say: "Version control, usually git, records every change. Who made it, when, and why. You can always go back to a version that worked."
    - show: "Tests check the code"
      say: "Tests are code that checks code. If someone later breaks the delivery fee rule, a test fails within seconds, not when a customer complains."
      code: |
        assert delivery_fee(498) == 30
        assert delivery_fee(499) == 0
    - show: "Ship small and often"
      say: "And continuous integration runs every test on every change, then ships it automatically. Small changes are easy to review, easy to test, and easy to undo."
    - show: "Why small is kind"
      say: "Someone sends you two thousand changed lines to check. You scroll, you sigh, you say, looks good. Someone sends you twenty lines, and you actually read them. Small changes aren't only safer. They're kinder."
  recap:
    - show: "History, tests, automation"
      say: "Git gives you history, tests give you safety, and automation makes shipping routine."
    - show: "Small is safe"
      say: "And small, frequent changes are much safer than big, rare ones."
    - show: "Write to your future self"
      say: "And write a proper message when you save. Not, fixed stuff. Say why. In six months, the person reading it will be you, and you'll have no memory of today."
---
## Why

Software is changed constantly, by many people, while real customers use it. Without discipline, every change risks breaking something that worked yesterday. The tools in this lesson are how teams change software fast *and* safely.

```guess
q: "Which release is less risky?"
options:
  - "One big one a month, tested thoroughly"
  - "Twenty small ones, each easy to undo"
answer: 1
why: "When something breaks after a small change, you know at once what it was. In a big one, you have to search among hundreds."
```

## What

- **Version control (git):** a history of every change to the code. Each saved change is a **commit** with a message saying why. **Branches** let you work on a change without disturbing others, and a **pull request** asks teammates to review it before it joins the main code.
- **Tests:** small programs that check your code does what it should.
  ```
  assert delivery_fee(498) == 30
  assert delivery_fee(499) == 0
  ```
  If someone breaks the rule later, the test fails immediately.
- **CI/CD (continuous integration / delivery):** a server that, on every change, builds the code, runs every test, and (if all pass) deploys it.

## How

A typical change at a modern company:

1. Create a branch: `git switch -c fix-delivery-fee`.
2. Change the code, and add a test that proves the fix.
3. Commit with a clear message: *"Free delivery from ₹499 inclusive (was exclusive)"*.
4. Open a pull request. A teammate reviews it; CI runs all tests.
5. Merge. CI/CD deploys it, often to a small share of users first.
6. Watch the metrics. If something looks wrong, roll back to the previous version.

This site works this way: every change is a commit, tests (more than 400 of them) run automatically, and every push to the main branch deploys.

## Gotcha

A test only proves what it checks. A suite of tests that all pass can still miss the one case that matters, like the ₹499 boundary. Write tests for edges and for bugs you've already had, so they can't come back.
