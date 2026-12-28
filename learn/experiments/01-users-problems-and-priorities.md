---
title: "Users, problems and priorities"
module: 0
minutes: 10
keyidea:
  - "People don't want your product. They want **progress** in some situation. Find the **job** they're hiring it for."
  - "Ask about **what they did last time**, not about what they would do. Opinions about the future are unreliable."
  - "Prioritise by **reach, impact, confidence and effort**, and write down the guesses so that they can be challenged."
reasoning:
  - kind: better
    prompt: "You want to know whether students need an app to find study partners. Which question tells you the most?"
    choices:
      - text: "\"Would you use an app that finds study partners?\""
        why: "Most people will politely say yes. It costs them nothing."
      - text: "\"On a scale from 1 to 10, how useful would this be?\""
        why: "A number for an imagined product is still an opinion about the future."
      - text: "\"Tell me about the last time you studied with someone. How did you find each other?\""
        correct: true
        why: "It shows whether this happens at all, how they manage today and where it hurts. If they never do it, that's an answer too."
    takeaway: "Ask what they did, not what they'd do."
video:
  why:
    - show: "Nobody wants a drill"
      say: "Nobody wants a drill. They want a hole in the wall. Actually, no. They don't want that either. They want the photo of their grandmother up in the living room, before she visits on Sunday. If you only ever talk about drills, you'll miss Sunday."
  how:
    - show: "What are they hiring it for?"
      say: "So we ask, what job is this person hiring us to do? Someone buys a milkshake at eight in the morning. Is it for the taste? No. It's a long, dull drive, and it keeps one hand busy. So you're not competing with other milkshakes. You're competing with a banana."
      points: ["When: a long, dull drive", "I want: something to do, and to eat", "So I can: arrive awake and not hungry"]
    - show: "Don't ask, would you use it?"
      say: "Now you go and talk to people. And there's one question that ruins everything. Would you use this? Of course they'll say yes. They're nice. They like you. It means nothing at all."
    - show: "Tell me about last time"
      say: "Ask instead, tell me about the last time. When did you last split a bill? What did you do? And then what? Now you're not hearing opinions. You're hearing what happened. If they can't remember a last time, then it probably isn't a problem for them."
      points: ["When did it last happen?", "What did you do?", "What was annoying about it?", "What have you tried already?"]
    - show: "Then be quiet"
      say: "And then be quiet. It's harder than it sounds. Count to five in your head. People fill a silence with the truth."
    - show: "Too many good ideas"
      say: "By now you've got thirty ideas, and time for three. Everyone's got a favourite, and the loudest voice usually wins. So put some numbers on it. How many people will it touch? How much will it help? How sure are we, honestly? And how long will it take?"
      points: ["Reach: how many people?", "Impact: how much does it help?", "Confidence: how sure are we?", "Effort: how long will it take?"]
    - show: "The numbers aren't the point"
      say: "Don't believe the score too much. It's only guesses, multiplied together. The point is what happens next. You said it'd reach ten thousand people, and I said five hundred. Good. Now we've found the thing we really disagree about."
  recap:
    - show: "What have they already tried?"
      say: "The best sign of a real problem? People have already built something ugly to get round it. A spreadsheet, a WhatsApp group, a notebook. If you see one of those, look closer."
    - show: "Talk to five people"
      say: "So this week, talk to five people. Don't tell them your idea. Just ask about last time. You'll be surprised by the third one."
---
## Why

Teams build many features that nobody needed, usually because they started from a solution. Time spent on the problem is the cheapest time in the whole project.

```guess
q: "You ask ten friends \"Would you use my app?\", and all ten say yes. What does it prove?"
options:
  - "There's demand"
  - "Almost nothing: they're being kind"
  - "The app is finished"
answer: 1
why: "Saying yes costs nothing. Ask when they last had the problem, and what they did about it."
```

## What

**Jobs to be done:** describe a need by its situation, not by the person's age or job title.

> **When** I'm splitting a dinner bill with friends, **I want** to know right away who owes what, **so I can** avoid asking for money later.

**Interviews** are for finding out about behaviour, not for collecting votes.

| Instead of | Ask |
|---|---|
| Would you use this? | When did this last happen? |
| Do you like this idea? | How do you deal with it today? |
| How much would you pay? | What have you spent on it so far, in money or time? |

**Prioritising with RICE:** `reach × impact × confidence ÷ effort`.

## How

**Interviewing**

1. Choose people who had the problem **recently**.
2. Follow one real story from start to finish.
3. Ask "what happened next?" and "why?" more than anything else.
4. Don't pitch. Write down their words, not your summary.
5. After 5 to 8 people of one kind, patterns start to repeat.

**RICE example**

| Idea | Reach per month | Impact | Confidence | Effort (weeks) | Score |
|---|---|---|---|---|---|
| Reorder with one tap | 20,000 | 1 | 80% | 4 | 4,000 |
| Dark mode | 30,000 | 0.25 | 90% | 3 | 2,250 |
| Group ordering | 5,000 | 2 | 50% | 10 | 500 |

Use rough scales for impact (0.25 small, 1 medium, 2 large). Then discuss the **inputs**. A changed assumption is worth more than a precise score.

Compare against doing nothing too. Some problems aren't worth solving this year.

## Gotcha

The people you can easily talk to are your happiest users. Those who left, or never started, know more about your problems. Make the effort to find some of them.
