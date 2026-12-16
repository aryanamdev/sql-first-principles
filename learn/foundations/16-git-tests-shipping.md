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
---
## Why

Software is changed constantly, by many people, while real customers use it. Without discipline, every change risks breaking something that worked yesterday. The tools in this lesson are how teams change software fast *and* safely.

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
