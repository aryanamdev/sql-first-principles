---
title: "Writing it down: PRDs and decision memos"
module: 3
minutes: 9
keyidea:
  - "A good **PRD** is short: the problem, who has it, how we'll know it's solved, what's in and what's **out**."
  - "A **decision memo** records the options, the choice, why, and what would make us change our mind."
  - "Write so that someone who **wasn't in the room** can act on it, and disagree with it."
reasoning:
  - kind: better
    prompt: "Which \"success\" line belongs in a PRD for a new search feature?"
    choices:
      - text: "\"Users love the new search.\""
        why: "Nobody can tell whether it happened."
      - text: "\"Launch search by 30 June.\""
        why: "That's delivery. You can launch on time and help no one."
      - text: "\"Within 30 days, the share of searches followed by an add-to-basket rises from 22% to 27%, and search time stays under 300 ms.\""
        correct: true
        why: "It names a behaviour, a starting point, a target, a period and a guardrail. Two people would agree on whether it was reached."
    takeaway: "If two people could disagree about whether you succeeded, define success again."
video:
  why:
    - show: "We agreed on this, didn't we?"
      say: "Six people leave a meeting. Everybody agreed. Great meeting. Two weeks later they compare what they've built, and there are six different things. Nobody was careless. They all agreed. They just agreed on different things."
    - show: "Writing finds the holes"
      say: "Talking hides that. You can say, we'll make it easy to pay, and everybody nods. Try writing down what easy means, and suddenly you've got questions. That's not a problem with writing. That's what it's for."
  how:
    - show: "The problem, not the button"
      say: "So begin with the problem. Not, add a split bill button. Say, when friends eat together, one person pays, and spends the next week chasing the others. Now your designer can think. And maybe there's something better than a button."
      points: ["Who has this problem?", "When does it happen?", "How do we know?", "What do they do today?"]
    - show: "How will we know?"
      say: "Then, how will we know that it worked? Write it before you build. In a month, a third of group orders are settled on the same day. If you leave this for later, whatever happened will turn out to be what you wanted."
    - show: "What we're not doing"
      say: "And here's the most useful section, and it's the one that people leave out. What we're not doing. No foreign money. No groups of more than ten. It feels negative. It'll save you more arguments than everything else put together."
      points: ["In: groups up to 10, UPI", "Out: foreign currency", "Out: splitting by item", "Later, maybe: recurring groups"]
    - show: "The memo: why we chose this"
      say: "The second kind is for decisions. Here are the three ways that we could've gone. Here's the one we chose, and here's why. And then a lovely line. We'd change our minds if. If it costs more than this. If fewer than that many people use it."
      points: ["The options, fairly described", "What we chose", "Why", "We'd change our mind if…"]
    - show: "For the person who isn't there"
      say: "Because in a year's time, somebody new will ask, why on earth did they do it like this? And there'll be a page with a date on it, and an answer. You'll have saved them from either breaking it, or being afraid to touch it."
  recap:
    - show: "One page"
      say: "Keep it to a page. Then give it to the person who's most likely to disagree, and ask, what have I missed? Do that before the meeting, not in it."
    - show: "Now it's your turn"
      say: "And that's the end of this one. You can find a real problem, choose a number, test it honestly, and write down what you learned. That's the job. Everything else is meetings."
---
## Why

Spoken agreement feels complete and rarely is. Writing forces choices to become visible while they're still cheap to change, and it keeps the reasons for later.

```guess
q: "Which section of a product document prevents the most arguments later?"
options:
  - "The introduction"
  - "What we're **not** doing"
  - "The list of authors"
answer: 1
why: "Everybody imagines a bit more than was agreed. Writing down the limits makes that visible while it's still cheap."
```

## What

| Document | Answers | When |
|---|---|---|
| **One-pager** | Is this problem worth our time? | Before committing |
| **PRD** (product requirements document) | What are we solving, and what counts as done? | Before building |
| **Decision memo** | What did we choose, and why? | At the moment of choice |

## How

**A small PRD**

> **Problem.** When friends order together, one pays and chases the rest. In 14 of 20 interviews, this took more than three days. 18% of our orders have 3 or more people.
>
> **Success.** Within 60 days, 33% of group orders are settled the same day (today 9%). Guardrail: payment failures don't rise.
>
> **In.** Equal split, up to 10 people, UPI requests, one reminder.
>
> **Out.** Splitting by item, foreign currency, credit.
>
> **Open questions.** Who handles a disputed share? (Asha, by 12 March)

**A decision memo**

> **Decision.** We'll send UPI requests instead of holding a shared balance.
>
> **Options.** (A) Shared wallet: smoothest, but likely needs a licence and months of work. (B) UPI requests: friends pay each other directly, live in 4 weeks. (C) Only show who owes what: easy, doesn't solve the chasing.
>
> **Why B.** It solves the main problem with the least risk.
>
> **We'd reconsider if** fewer than 20% of requests are paid within a day.
>
> *Decided 10 March, by Meera. Consulted: legal, payments.*

**Before you send it:** can a new colleague say what to build and what not to build? Does it name one owner? Is every "easy", "fast" and "many" replaced by a number?

## Gotcha

A PRD isn't a contract to be followed whatever you learn. If the first version shows that people settle up without reminders, change the document, note why, and drop the reminder.
