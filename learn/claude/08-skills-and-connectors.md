---
title: "Skills and connectors"
module: 2
minutes: 12
keyidea:
  - "A **skill** is a folder with instructions for a kind of task. It loads only when it's needed."
  - "The **description** decides when a skill is used. Write it with the words that people really say."
  - "A **connector** gives access to your apps (mail, files, calendar). Give only the access the task needs."
labs:
  - title: "write a SKILL.md"
    prompt: |
      Write a small skill for a task that you've explained more than once. Start with `---`, `name` and `description`.
    starter: |
      ---
      name:
      description:
      ---
    solution: |
      ---
      name: meeting-notes
      description: Turns rough meeting notes into a summary with decisions and tasks. Use when someone pastes meeting notes or asks for minutes, action items or a meeting summary.
      ---

      1. List the decisions first, one line each.
      2. List the tasks with owner and date. If one is missing, write "owner?" or "date?".
      3. Add open questions.
      4. Don't invent anything that isn't in the notes.
      5. Keep it under 200 words.
    weak: |
      The skill was not used. The request was "Can you write up the action items from this?", and nothing in the description says that this skill is meant for that.
    strong: |
      Used the skill for "Can you write up the action items from this?"

      **Decisions**
      - Launch moves to 14 March.

      **Tasks**
      - Update the price page: Asha, 7 March
      - Tell the partners: owner?, before launch

      **Open questions**
      - Do we need a new photo?
    checks:
      - label: "Starts with --- and has a name"
        test: "^\\s*---[\\s\\S]*name:\\s*\\S+"
      - label: "The description says when to use it"
        test: "description:[^\\n]*(\\n\\s+[^\\n]*)*(use (this )?(when|for|if|it)|when (someone|the user|you|asked))"
      - label: "Has at least three instructions below the header"
        test: "---[\\s\\S]*---[\\s\\S]*(\\n\\s*(\\d+[.)]|[-*])\\s+\\S[^\\n]*[\\s\\S]*?){3,}"
      - label: "Has a rule for missing facts or a limit"
        test: "don.t|do not|never|missing|if .*(write|say|ask|stop)|under \\d+|at most"
reasoning:
  - kind: tool
    prompt: "Every week, three colleagues ask Claude for a customer offer, and get three different formats. What helps most?"
    choices:
      - text: "Remind everybody to write better prompts."
        why: "They'd each write a different better prompt."
      - text: "A shared skill with the steps, the template and a check, and a description with the words they use."
        correct: true
        why: "The knowledge moves from three heads into one place, and gets better whenever someone improves it."
      - text: "A connector to the mail system."
        why: "It would send three different formats faster."
    takeaway: "If you've explained it three times, write it down once, for people and for the model."
video:
  why:
    - show: "The recipe card"
      say: "In a good restaurant kitchen, there's a card on the wall for each dish. A new cook doesn't need to have worked there for ten years. When somebody orders the dal, he reads the card for the dal. Not all forty of them."
  how:
    - show: "A card for each job"
      say: "That's what a skill is. A card that says, this is how we write our monthly report. These four sections, this order, check the total against the invoice list. Write it once, and it's done that way every time."
      points: ["One folder per task", "SKILL.md: the instructions", "Extra files, templates, scripts", "Loaded only when needed"]
    - show: "The title on the card"
      say: "But the cook has to find the right card. He only looks at the titles. So the description's the most important line. Not, report helper. But, use this when someone asks for the monthly sales report, or says, month end numbers."
      points: ["Weak: \"Report helper\"", "Better: \"Use when someone asks for", "the monthly sales report\""]
    - show: "Hands and eyes"
      say: "A connector's something else. The card tells it how. A connector gives it hands. It can look into your calendar, or your documents. So together it can find last month's numbers, and then write them up the way you like."
    - show: "Whose keys are those?"
      say: "And with hands comes a bit of caution. If you connect your email, it can read your email. So ask yourself, does this job need to send things, or only read? And let it ask before it sends."
  recap:
    - show: "When you've explained it three times"
      say: "Here's when to write one. When you've explained the same thing three times. The fourth time, write the card."
---
## Why

Good ways of working live in people's heads. Each new chat has to learn them again, and each colleague explains them differently. A skill writes them down in a form that both people and models can use.

```guess
q: "A skill has the description \"Helps with documents\". What happens?"
options:
  - "It's used for every document perfectly"
  - "It's used at the wrong moments, or not at all, because the description doesn't say when"
  - "An error"
answer: 1
why: "At first the model sees only the name and description. They have to say what the skill does **and** when to use it, in the words that people would use."
```

## What

```
monthly-report/
├── SKILL.md          instructions, with a description at the top
├── template.docx     used only when needed
└── check_totals.py   a script for the part that must be exact
```

```markdown
---
name: monthly-report
description: Writes the monthly sales report. Use when someone asks for the
  monthly report, month-end numbers or the sales summary.
---

1. Read the invoice export. Exclude cancelled invoices.
2. Compare with last month, per region.
3. Run check_totals.py. If the totals differ, stop and say so.
4. First line: what changed and what we should do.
```

**Progressive disclosure:** first only the description is in context, then the instructions when the skill is used, and other files only when they're needed. That's why many skills cost little.

| | Project instructions | Skill | Connector |
|---|---|---|---|
| Is | Always there | There when needed | Access to an app |
| For | Facts about this work | How to do a task | Reading and doing things |

## How

1. Do the task once with the model, and correct it until it's right.
2. Write down what you had to correct. That's your skill.
3. Give exact steps where mistakes are costly, and freedom where they aren't.
4. Try it with three different requests, in different words.
5. Keep it short. If it grows, move the details into separate files.

## Gotcha

A skill can contain scripts and instructions that run with your access. Only install skills from people you trust, and read them first, as you would with any program.
