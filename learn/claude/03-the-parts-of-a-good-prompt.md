---
title: "The parts of a good prompt"
module: 1
minutes: 12
keyidea:
  - "Say the **goal**, the **context**, the **format** and the **limits**. Then say what to do when something's missing."
  - "Explain **why**. A reason lets the model handle cases you didn't think of."
  - "If a colleague without context would have to ask, the prompt isn't finished."
labs:
  - title: "the landlord email"
    prompt: |
      Your heating has been broken for 9 days. You've called twice, and there's a baby at home. Write a prompt for an email that gets the landlord to act this week, without spoiling the relationship.
    starter: |
      Write an email to my landlord about the heating.
    solution: |
      Write an email to my landlord. Goal: he sends someone to repair the heating this week.
      Context: it has been broken for 9 days. I called on Monday and Thursday and got no reply. We have a baby at home.
      Format: under 120 words, polite but firm, ending with one clear question: which day can someone come?
      Don't threaten legal action, because we want to stay on good terms.
      If a fact is missing, ask me instead of inventing it.
    weak: |
      Subject: Heating

      Dear Sir or Madam,

      I hope this email finds you well. I am writing to bring to your attention an issue regarding the heating. I would greatly appreciate it if you could look into this matter at your earliest convenience.

      Kind regards,
      [Your name]
    strong: |
      Subject: No heating for 9 days, can someone come this week?

      Hello Mr Desai,

      our heating has now been broken for nine days. I called on Monday and Thursday but couldn't reach you. We have a small baby at home, and the flat is getting very cold at night.

      Could you please send someone this week? I'm at home every day after 4 pm, and I can make another time work if that's easier.

      Which day can someone come?

      Thank you,
      [Your name]
    checks:
      - label: "Says what should happen (a repair, a visit, this week)"
        test: "(this week|repair|send (someone|a|an)|fix|visit|come)"
      - label: "Gives the facts: how long, or that you've called"
        test: "(9|nine)\\s*days|called|phoned|twice"
      - label: "Mentions the baby, so the urgency is clear"
        test: "baby|infant|child"
      - label: "Sets a length or format"
        test: "\\d+\\s*words|short|sentences|paragraph|lines|brief"
      - label: "Sets the tone or a limit"
        test: "polite|friendly|firm|good terms|relationship|don.t threat|no threat|no legal|calm|respectful"
reasoning:
  - kind: better
    prompt: "You want answers without technical jargon. Which instruction works best?"
    choices:
      - text: "\"NEVER use jargon!!!\""
        why: "It shouts, but it doesn't explain what counts as jargon for these readers."
      - text: "\"The readers are parents without a technical background, so explain any term that they wouldn't meet in daily life.\""
        correct: true
        why: "The reason lets the model judge every single word, including those you didn't think of."
      - text: "\"Write simply.\""
        why: "It helps a little. But simple for whom?"
    takeaway: "Don't only say what you want. Say who it's for and why."
video:
  why:
    - show: "Get me something nice"
      say: "You send your flatmate to the shop. Get me something nice for dinner. He comes back with ice cream, and he's very pleased with himself. Whose fault is it? He did just what you said. You had a picture in your head, and you forgot to send it."
  how:
    - show: "What's it for?"
      say: "So first, the goal. Not, write an email. But, write an email that gets our landlord to fix the heating this week. Now it knows what a good one would look like."
    - show: "What do they need to know?"
      say: "Then the context. It's been broken for nine days. We've already called twice. There's a baby in the house. You know all of that. It doesn't. You wouldn't believe how often this is the only thing that's missing."
      points: ["Nine days without heating", "Called twice, no reply", "A baby in the house"]
    - show: "What should it look like?"
      say: "Then the shape. Under a hundred and twenty words. Polite, but firm. And the limits. Don't threaten him with a lawyer. We've still got to live here."
      points: ["Under 120 words", "Polite but firm", "No legal threats"]
    - show: "Tell it why"
      say: "And here's a small thing that makes a big difference. Say why. Not only, no abbreviations, but, no abbreviations, because my grandmother's going to read it. Now it'll also avoid slang, and small print, and you never even mentioned those."
    - show: "And if it doesn't know?"
      say: "And last, tell it what to do when it doesn't know. If something's missing, ask me. Otherwise it'll fill the hole with something that sounds good. It's very polite about holes."
  recap:
    - show: "The stranger test"
      say: "Give your prompt to a friend who knows nothing about it. Could they do the job? If they'd have to ask you three things, put those three things in."
---
## Why

Most disappointing answers come from missing information, not from a weak model. You know the situation so well that you don't notice what you left out.

```guess
q: "Which addition improves \"Write a message to my team about the new process\" the most?"
options:
  - "\"Make it really good\""
  - "\"You are a world-class writer\""
  - "\"They'll read it on their phones between customers. They only need to know what changes on Monday\""
answer: 2
why: "It gives the audience, the situation and what matters. Praise and grand titles add no information. A role can set a useful tone, but it doesn't replace context."
```

## What

| Part | Question it answers |
|---|---|
| **Goal** | What should be different afterwards? |
| **Context** | What would a new colleague need to know? |
| **Format** | How long, for whom, in which form? |
| **Limits** | What must not happen, and why? |
| **If unsure** | Ask, leave blank, or say so? |

## How

**Before**

> Write an email to my landlord about the heating.

**After**

> Write an email to my landlord. **Goal:** he sends someone this week.
> **Context:** the heating has been broken for 9 days. I called on Monday and Thursday, no reply. We have a baby at home.
> **Format:** under 120 words, polite but firm, with one clear question at the end.
> **Limits:** no legal threats, because we want to keep a good relationship.
> If you need a fact that I haven't given, ask me first.

Say what you want instead of what you don't: "three short paragraphs" works better than "not too long". After the first answer, correct it as you would with a person: "warmer, and move the date to the first line".

## Gotcha

Capital letters and "CRITICAL!!!" were once used to force attention. Current models follow normal sentences well, and shouting can make them overdo that one rule. A calm reason works better.
