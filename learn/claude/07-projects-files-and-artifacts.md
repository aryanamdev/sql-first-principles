---
title: "Projects, files and artifacts"
module: 2
minutes: 10
keyidea:
  - "A **project** keeps instructions and files together, so you don't explain the same things every time."
  - "An **artifact** is a finished piece you keep, edit and share: a document, a page, a small tool."
  - "Start a **new chat** for a new subject. Long mixed chats make answers worse."
labs:
  - title: "instructions for a project"
    prompt: |
      Write project instructions (5 to 10 lines) for something you do regularly: a newsletter, exam preparation, a weekly report.
    starter: |
      Help me with my weekly report.
    solution: |
      Who: I'm an operations analyst at a delivery company. The readers are three busy managers.
      Goal: a one-page report every Monday that says what changed and what to do.
      Style: short sentences, numbers with last week's comparison. The file "good-report.pdf" shows the style I like.
      Always: put the recommendation in the first line, and ask me if a number is missing.
      Never: invent reasons for a change. Say "cause unknown" instead.
    weak: |
      Of course! I'd be happy to help with your weekly report. Could you tell me who it's for, what it should cover, how long it should be and which data you have?
    strong: |
      **Recommendation: add two riders in Andheri on weekday evenings.**

      - Late deliveries: 14% (last week 9%). Two thirds of the increase is Andheri, 6 to 9 pm.
      - Orders: 4,120 (+3%). Refunds: ₹41,000 (+₹2,000).
      - Kurla improved from 12% to 8%. Cause unknown.

      One number is missing: rider hours for Sunday. Could you send it to me?
    checks:
      - label: "Says who you are or who it's for"
        test: "(who|i.m|i am|reader|audience|for (my|our|the|three|busy)|students?|managers?|customers?)"
      - label: "Says what the goal is"
        test: "goal|purpose|so that|should (help|say|show)|report that|every (week|monday|friday|day)"
      - label: "Describes the style or points to an example"
        test: "style|tone|short|simple|friendly|example|like the file|words|sentences|bullet"
      - label: "Has a rule for missing facts or things to avoid"
        test: "never|don.t|do not|always|ask me|missing|invent|avoid"
reasoning:
  - kind: better
    prompt: "After two hours in one chat, the answers begin to ignore your early instructions. What's best?"
    choices:
      - text: "Repeat the instructions in capital letters."
        why: "The chat is still full of old material."
      - text: "Start a new chat with a short summary of where you are, and put the lasting instructions into a project."
        correct: true
        why: "A fresh, focused context gives better answers and is faster. The project keeps what should always hold."
      - text: "Keep going, it will recover."
        why: "The chat only gets longer."
    takeaway: "Lasting things go in the project, results in artifacts, and each subject gets its own chat."
video:
  why:
    - show: "Explaining it all again"
      say: "Good morning, it's me, I study economics in Pune, I'm writing about small shops, please don't use difficult words. If you type that every single morning, you've got two jobs. Yours, and being a tape recorder."
  how:
    - show: "Give it a desk of its own"
      say: "So make a project. Think of it as a desk that's only for this. On it are your notes, your outline, the three papers, and a card that says how you like things done. Every conversation at that desk starts with all of that already there."
      points: ["Instructions: how you like it", "Files: notes, papers, data", "Every chat there knows them"]
    - show: "Keep the card short"
      say: "And keep that card short. Who you are, what it's for, what a good answer looks like. If it's three pages long, then even you wouldn't read it."
    - show: "Things you keep"
      say: "Then, some answers aren't talk. They're things. A report, a table, a small calculator. Those don't belong in the middle of a chat, where you'll never find them again. That's what artifacts are. They live by themselves, and you can change them, and share them."
    - show: "A clean table"
      say: "And one habit that I'd really recommend. New subject, new chat. If you've been talking about your essay for an hour, and then ask for a dinner recipe, all of that essay's still on the table. It costs, and it confuses."
  recap:
    - show: "Try it with one thing"
      say: "Take one thing that you do every week. Make a project for it, today. Five lines of instructions, two files. Next week, you'll wonder how you managed without it."
---
## Why

A model starts every chat without knowing your situation. If you repeat it each time, you waste effort and get slightly different results. If you don't, you get general answers.

```guess
q: "You use Claude every week for the same newsletter. What saves the most work?"
options:
  - "One endless chat with all the newsletters"
  - "A project with the style guide, two good past issues and short instructions"
  - "A longer first message every week"
answer: 1
why: "The project gives each new chat the same good start. An endless chat gets slow and mixes old issues with new ones."
```

## What

| Feature | Use it for |
|---|---|
| **Project** | Work that continues: shared files and instructions |
| **Artifact** | Results you keep: a document, a web page, a chart, a small app |
| **Memory** | Preferences that hold everywhere, if you switch it on |
| **Web search** | Facts that may have changed, with sources |

Menus and plan limits change often, so look at Claude's Help Center for the current details.

## How

**Good project instructions** fit in ten lines:

```
Who: I run a student newsletter, 400 readers, aged 18 to 22.
Goal: one issue each Friday, readable in 3 minutes.
Style: short sentences, friendly, no slogans. See "issue-12" as a model.
Always: ask me if a date or a name is missing.
Never: invent quotes.
```

- Add **a few** good files, not everything you own.
- Remove outdated ones. An old price list is worse than none.
- When a chat has gone wrong twice, start a new one with a better first message.

## Gotcha

Before you share an artifact or a project, look at what's inside. A file with customer names or salaries stays visible to those who are allowed to open it.
