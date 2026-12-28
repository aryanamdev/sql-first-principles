---
title: "What changes in the AI era, and what doesn't"
module: 0
minutes: 10
keyidea:
  - "AI makes **producing** cheap: drafts, code, summaries. It doesn't make **deciding** or **being responsible** cheap."
  - "Work moves towards three things: framing the task, giving context, and **checking the result**."
  - "Learn the basics properly. You can't check what you couldn't recognise as wrong."
labs:
  - title: "plan a piece of work with AI"
    prompt: |
      Choose a real task from your week (a report, an assignment, a bug). Write a few lines: what you'll **delegate**, how you'll **check** it, and what you'll **decide** yourself.
    starter: |
      Task:
      I will delegate:
      I will check it by:
      I will decide:
    solution: |
      Task: monthly summary of support tickets for my manager.
      I will delegate: grouping 300 tickets by topic, and a first draft of the summary.
      I will check it by: reading 20 tickets myself and comparing the groups, and by counting the tickets per group so that they add up to 300.
      I will decide: which two problems we recommend fixing first, because I know what the team can do this month.
    weak: |
      Sounds like a plan, but there's a gap: if nobody has decided how to check the result, mistakes will go straight through. Say what you'd look at or count.
    strong: |
      That's a plan someone could follow. The AI does the tedious part, there's a check that would catch a mistake, and the decision stays with a person who has the context.
    checks:
      - label: "Names something to delegate"
        test: "delegate:\\s*\\S.{8,}"
      - label: "Says how it will be checked, with something you can count, compare or read"
        test: "check[^\\n]*:\\s*.*(count|compar|read|test|source|add up|sample|recalculat|verify|against|by hand|run)"
      - label: "Keeps a decision for you"
        test: "decide:\\s*\\S.{8,}"
reasoning:
  - kind: frame
    prompt: "A teammate says: \"I don't need to learn SQL, the AI writes it.\" What is the best reply?"
    choices:
      - text: "\"True, SQL is finished.\""
        why: "Somebody still has to notice when a join doubles the revenue."
      - text: "\"You need less practice typing it, and as much understanding as before. How would you notice a wrong query?\""
        correct: true
        why: "The need moves from writing to judging. You can't judge what you don't understand."
      - text: "\"Never use AI for SQL.\""
        why: "You'd give up a real advantage for no reason."
    takeaway: "AI makes answers cheap. Knowing which answer is right stays valuable."
video:
  why:
    - show: "The calculator in class"
      say: "When calculators came into schools, people said, children will forget how to do maths. And some teachers said, now it doesn't matter any more. Both were wrong. The calculator took over the long division. It never took over knowing which numbers to divide."
    - show: "Same story, bigger calculator"
      say: "This one writes, codes, and draws. So it's a much bigger calculator. But if you don't know what you want, you'll now get the wrong thing much faster, and beautifully formatted."
  how:
    - show: "Typing got cheap"
      say: "So what changed? Typing got cheap. A first draft used to take a morning. Now it takes a minute. So nobody will pay you for a first draft any more."
      points: ["Cheaper now: drafts, code, summaries", "Still hard: what to build", "Still hard: is it right?", "Still yours: the responsibility"]
    - show: "Checking got valuable"
      say: "And what got more valuable? Knowing whether it's any good. If the AI writes two hundred lines, somebody has to be able to say, line forty's wrong. That's you. And you can only do it if you've understood the thing yourself, at least once."
    - show: "Three jobs"
      say: "I like to think of it as three jobs. You delegate, like a good manager. You check, like a good editor. And you decide, like someone whose name's at the bottom of the page. The middle one's the one that people skip."
      points: ["Delegate: a clear task", "Check: with evidence", "Decide: your name is on it"]
  recap:
    - show: "Your name's on it"
      say: "When something goes wrong, nobody will accept, the AI did it. It's your report, your code, your message. That isn't meant to scare you. It's simply a good test. Would I put my name under this?"
    - show: "Use it like a gym"
      say: "One last thing. While you're learning, try it yourself first, for ten minutes. Then ask. If somebody else lifts the weights, it's not your arms that get stronger."
---
## Why

Some people say AI will do everything, others say it's useless. Neither helps you decide what to learn. It's better to ask which **parts** of the work changed.

```guess
q: "A junior analyst uses AI to write queries. Which skill becomes more important than before?"
options:
  - "Typing SQL quickly"
  - "Recognising that a query answers the wrong question"
  - "Remembering the exact names of functions"
answer: 1
why: "The first and third are what AI does well. Noticing that revenue was counted twice, or that \"active\" was misunderstood, needs a person who understands the data and the business."
```

## What

| Part of the work | What AI changes |
|---|---|
| Framing: what do we need? | Little. It can ask good questions |
| Context: what matters here? | It only knows what you give it |
| Producing: draft, code, chart | A lot faster |
| Checking: is it right? | It can help, but you decide what counts as proof |
| Deciding and answering for it | Nothing |

## How

Decide for each task:

- **Easy to check, tedious to do** (tests, formats, first drafts): delegate freely.
- **Hard to check, costly if wrong** (legal, medical, money): use it for ideas, and get proof from elsewhere.
- **Something you want to learn:** try first, then compare.

A simple habit: before you ask, write down how you'll know that the answer is right.

## Gotcha

Fluent text feels correct. We judge people by how clearly they speak, and that instinct fails here. Slow down exactly when an answer sounds perfect.
