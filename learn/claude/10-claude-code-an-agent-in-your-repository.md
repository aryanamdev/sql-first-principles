---
title: "Claude Code: an agent in your repository"
module: 3
minutes: 12
keyidea:
  - "Claude Code **reads your project, edits files, runs commands** and looks at the results, in a loop."
  - "Give it an outcome, the place to look, and **a check it can run**. The check is what makes it reliable."
  - "You stay the reviewer: read the changes, keep them small, commit often."
labs:
  - title: "a task for a coding agent"
    prompt: |
      In your project, the search page shows deleted products. Write the task for a coding agent.
    starter: |
      fix the search
    solution: |
      Bug: the search page shows products that were deleted. Expected: deleted products never appear.
      Look at the query in src/search.py first. Products have a deleted_at column.
      Write a test that reproduces it and fails, then fix it. Don't change the database schema.
      You're done when the new test and the whole test suite pass. Then show me the diff.
    weak: |
      I've improved the search page: it's now faster, has a new layout and sorts the results by relevance. I changed 9 files.

      (Deleted products still appear.)
    strong: |
      The query in src/search.py didn't filter out deleted products.

      1. Added test_search_hides_deleted. It failed, as expected.
      2. Added "deleted_at IS NULL" to the query.
      3. New test passes, full suite: 143 passed.

      2 files changed. The export page uses a similar query and may have the same problem. Should I look at it?
    checks:
      - label: "Describes what goes wrong"
        test: "deleted"
      - label: "Says what should happen"
        test: "should|expected|must not|never (appear|show)|not (appear|show|be shown)"
      - label: "Points to a place to start"
        test: "(src|\\.py|\\.ts|\\.js|file|folder|look (at|in)|query|search\\.)"
      - label: "Asks for a test that shows the bug"
        test: "test"
      - label: "Says when it's done"
        test: "done when|finished when|you.re done|until|suite pass|tests? pass|all tests"
reasoning:
  - kind: ai
    prompt: "An agent reports: \"Fixed! All tests pass.\" The diff shows that it changed the expected value in a test from 100 to 99.99. What do you think?"
    choices:
      - text: "Fine, it's nearly the same."
        why: "In a payment system, that paisa is the bug."
      - text: "It may have made the test fit the bug. Find out which value is right before accepting it."
        correct: true
        why: "The test described what should happen. Changing it needs a reason from the business, not from the code."
      - text: "Tests are unreliable, delete it."
        why: "The test did its job. It showed you where to look."
    takeaway: "Give it a finish line it can check, then read the diff as if a stranger had written it."
video:
  why:
    - show: "The colleague who can touch things"
      say: "With a chat, you copy the code, paste it, copy the answer, paste it back, run it, copy the error. You're a postman. Now imagine that your colleague can sit down at the computer himself. He opens the files, he runs the tests, he sees the error. That's Claude Code."
  how:
    - show: "It works in rounds"
      say: "It works in rounds. Look around. Make a change. Run something, and see what happened. If it's red, try again. It's the agent loop, but inside your own project."
      points: ["Read files", "Change something", "Run it", "Look at the result", "Again, until it's done"]
    - show: "Give it a finish line"
      say: "So the most helpful thing you can give it is a finish line that it can see. Not, fix the login. But, users are logged out after five minutes. Start in the session file. You're done when this test passes. Now it doesn't have to ask you whether it's finished. It knows."
    - show: "Red first"
      say: "For a bug, ask for a test that fails first. That proves that it's understood the problem. Then let it fix it, and watch the test turn green. If it starts with the fix, then nobody knows what it's actually fixed."
      points: ["Write a test that fails", "Fix it", "Test passes", "Nothing else broke"]
    - show: "You're still the reviewer"
      say: "And then you read it. Really. Look at what changed. If you can't explain a line, ask. If it changed twelve files, and you'd expected two, ask why. It's your name in the history."
  recap:
    - show: "Start with a question"
      say: "If you're new to a project, don't begin by changing anything. Ask it, where does a payment get saved, and who calls that? It's like having somebody who's worked there for years, and never gets tired of your questions."
    - show: "Small, and often"
      say: "And make small steps. One thing, look, commit. Next thing. Then if it goes wrong, you lose ten minutes, not a day."
---
## Why

A chat window can't see your project or run your tests. You carry everything back and forth and leave out something important. A coding agent works where the code is, and notices its own mistakes when it can run a check.

```guess
q: "Which request will most likely succeed without your help?"
options:
  - "\"Make the checkout better\""
  - "\"`total()` in `cart.py` is ₹1 off with 3 items at 33.33. Write a failing test, fix it, and run the test suite\""
  - "\"Fix all bugs\""
answer: 1
why: "It names the symptom, the place and an example, and gives a check that can be run. For the other two, nobody can say when they're done."
```

## What

**Claude Code** runs in the terminal, in VS Code and JetBrains, in the desktop app and in the browser. It needs a paid Claude plan or an API account. Installation on macOS, Linux and WSL (check the current documentation first):

```bash
curl -fsSL https://claude.ai/install.sh | bash
cd your-project
claude
```

| You want to | Do |
|---|---|
| Understand code | Ask questions, no changes |
| Stop it | `Esc` |
| Go back to an earlier point | `/rewind` |
| Begin a new, unrelated task | `/clear` |
| Shorten a long session | `/compact` |

## How

**A good task has four parts:**

> **What:** users are logged out after 5 minutes, expected 30.
> **Where:** probably `src/auth/session.py`.
> **Limits:** don't change the public functions.
> **Done when:** a new test for this passes, and so does the whole suite.

If you've corrected the same thing twice, stop. Start again with `/clear` and a better description that includes what you've learned.

For larger changes, ask for a **plan** first, and read it. Changing a plan costs a minute.

## Gotcha

"All tests pass" isn't the same as "it works". An agent can weaken a test to make it green, usually without meaning harm. Look at changes in test files with extra care.
