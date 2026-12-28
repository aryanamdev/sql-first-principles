---
title: First principles thinking
module: 0
minutes: 8
keyidea:
  - '**First principles thinking**: break a problem down to the facts you are sure of, then build up from there.'
  - '**Reasoning by analogy** ("others do it this way") is fast but copies other people''s assumptions and mistakes.'
  - Ask "what must be true?" and "why?" until you hit something you can measure or prove.
reasoning:
  - kind: concept
    prompt: |
      Your team's website is slow. A senior says: *"Big companies use a CDN, let's buy one."* What is the first-principles response?
    choices:
      - text: "Agree: if big companies use it, it must be right."
        why: That is reasoning by analogy. Big companies have big companies' problems. Yours may be different.
      - text: "Find out where the time actually goes (network, server, database, images) before choosing a fix."
        correct: true
        why: |
          Slow is a symptom. If 90% of the time is one slow database query, a CDN changes nothing. Measuring breaks "slow" into parts you can reason about, and the fix follows from the biggest part.
      - text: "Rewrite the site in a faster language."
        why: Another guess. It might take months and fix nothing if the time is spent waiting on the network or the database.
    takeaway: |
      First principles starts with measurement: break the problem into parts you can see, then fix the part that matters.
video:
  why:
    - show: "Grandmother's fish"
      say: "There's an old story about a woman who always cut the ends off a fish before cooking it. Her mother did it. Her grandmother did it. One day she asked her grandmother why. And the answer was, my pan was too small."
    - show: "Most decisions are copied"
      say: "Most decisions are copied. That's how it's always done. Google does it this way. And copying is fast, and often fine."
    - show: "Copying fails when it matters"
      say: "But copying fails exactly when it matters. When your situation is new, or when the thing everyone copies was a mistake."
  how:
    - show: "Break it down to facts"
      say: "First principles thinking means breaking a problem down to the things you know for sure, and building back up from there."
    - show: "Five thousand users"
      say: "Is our server bill too high? By analogy: other startups pay two lakh a month. From first principles: five thousand users, ten pages a day, fifty milliseconds each. That's about forty minutes of work a day. One small server is plenty."
    - show: "Ask why until you can measure"
      say: "The routine is simple. State the goal precisely. Write down your assumptions. Ask, is that true, until you reach something you can measure. Then rebuild from what survived."
    - show: "Not everything needs this"
      say: "Now, don't do this for everything. You'd never leave the house. Copy for the small things, and save this kind of thinking for the decisions that are expensive to get wrong."
  recap:
    - show: "Facts, not habits"
      say: "Build your answer from facts you can check, not from what everyone else does."
    - show: "Know why it works"
      say: "And use existing solutions, but know why they work, so you can tell when they don't fit."
    - show: "Ask about the pan"
      say: "So the next time somebody says, that's how it's done, smile, and ask about the pan."
---
## Why

Most decisions are made by copying. "That's how it's always done." "Google does it." Copying is fast and often fine. But it fails exactly when it matters: when your situation is new, or when the thing everyone copies was a mistake.

Engineers who can reason from the ground up are the ones who fix problems nobody else could, and who can explain *why* a design works instead of just that it works.

```guess
q: "\"All start-ups pay ₹2 lakh for servers, so we need to as well.\" What kind of thinking is that?"
options:
  - "First principles"
  - "Copying by analogy"
  - "Mathematics"
answer: 1
why: "It may be right, but nothing was checked. First principles asks how many users you have and how much work that really is."
```

## What

**First principles thinking** means breaking a problem into its most basic truths, the things you know for sure, and rebuilding a solution from those truths instead of from habit.

Compare two ways of answering "is this too expensive?":

- **By analogy:** "Other startups pay ₹2 lakh a month for servers, so we will too."
- **From first principles:** "We have 5,000 users. Each loads 10 pages a day. Each page needs about 50 ms of server time. That is about 40 minutes of server time a day. One small server is plenty."

The second answer is built from facts you can check. If one fact changes (users grow 100×), you know exactly which part of the answer changes too.

## How

A simple routine you can use on any problem:

1. **State the goal precisely.** Not "make it fast" but "the checkout page loads in under 2 seconds on a 4G phone".
2. **List what you assume.** Write each assumption down.
3. **Ask "why?" or "is that true?" for each.** Keep going until you reach something you can measure, look up or prove.
4. **Rebuild from what survived.** The solution often looks different from what everyone else does, and that is fine.

Every lesson on Day Zero starts with **why the idea exists**: the problem people had before it was invented. That is first principles applied to learning. If you know the problem, you can rebuild the idea yourself when you forget the details.

## Gotcha

First principles is not "ignore what others know". Existing solutions hold a lot of hard-won knowledge. Use them, but know *why* they work, so you can tell when they don't fit.
