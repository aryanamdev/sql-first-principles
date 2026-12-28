---
title: "Checking what it says"
module: 2
minutes: 11
keyidea:
  - "Check in proportion to **what a mistake would cost**."
  - "Facts need a **source**, numbers need a **recalculation**, code needs a **run**. \"Are you sure?\" proves nothing."
  - "Ask it to argue **against** its own answer, in a new chat if possible."
labs:
  - title: "ask for something you can check"
    prompt: |
      The AI has told you: "Remote workers are 13% more productive, studies show." You want to use this in a presentation. Write a follow-up that gives you something you can check. Don't just ask whether it's sure.
    starter: |
      Are you sure?
    solution: |
      Which study is the 13% from? Give the authors, year, title and a link, and quote the sentence with the number. Say who was studied, how many people and in which job, and whether later studies found something different. If you can't name the source with certainty, say so, and don't guess.
    weak: |
      You're right to ask, and I apologise for any confusion. Yes, studies generally show that remote workers can be more productive, although results vary.
    strong: |
      The figure is usually traced to one experiment with call-centre staff at a Chinese travel company. I should be careful: it covers one company and one kind of job, so "remote workers are 13% more productive" says much more than the study does.

      Please look up the paper itself before you quote it, and check the sample and the year. If you can't find the sentence with 13%, leave the number out.
    checks:
      - label: "Asks for the source"
        test: "source|which stud(y|ies)|who (wrote|did)|author|title|link|paper|reference"
      - label: "Asks for something exact that you can look up"
        test: "quote|year|link|title|exact|page|sentence"
      - label: "Asks who or what was studied"
        test: "who was|how many|sample|which (job|country|company|people)|participants|conditions|measured"
      - label: "Allows it to say it doesn't know"
        test: "if you (can.t|cannot|don.t|aren.t|are not)|not sure|don.t (guess|invent|know)|uncertain|say so"
reasoning:
  - kind: ai
    prompt: "You ask an AI to check its own report. It answers: \"I've reviewed everything carefully, and all figures are correct.\" What's that worth?"
    choices:
      - text: "A lot, because it checked."
        why: "You have no evidence that anything was checked."
      - text: "Nothing, until it shows how: the recalculation, the source or the test, which you can look at."
        correct: true
        why: "A claim about checking isn't a check. Ask for the evidence, not the assurance."
      - text: "It proves that there are no big mistakes."
        why: "Big mistakes come with the same sentence."
    takeaway: "Don't ask whether it's right. Ask for something that would show it if it were wrong."
video:
  why:
    - show: "The confident tourist guide"
      say: "You're on a walking tour. The guide's wonderful. Funny, quick, knows every building. Then he says something about your own street. And it's completely wrong. Now, what do you think about everything else that he's told you?"
  how:
    - show: "How much would it hurt?"
      say: "You can't check everything. So ask, what happens if this is wrong? A birthday poem? Nothing. A dose of medicine, a contract, the salary run? Then you check, every time."
      points: ["Harmless: just use it", "Embarrassing: take a quick look", "Costly or dangerous: real proof"]
    - show: "Three kinds of proof"
      say: "And there are three kinds of proof. For a fact, go to the source, and really open it. For a number, work it out again, in a different way. For code, run it. Reading it and nodding isn't a test."
      points: ["Fact: open the source", "Number: calculate it another way", "Code: run it"]
    - show: "Are you sure is a trap"
      say: "Please don't ask, are you sure? It's like asking a waiter if the fish is fresh. You might hear yes. Or it'll apologise, and change something that was right. Neither of them tells you anything."
    - show: "Hire a critic"
      say: "Better, ask for a fight. Here's a plan. Find the three biggest problems with it. And do that in a fresh chat, so that it isn't defending its own work. It's surprisingly good at being nasty when you ask politely."
  recap:
    - show: "Check your weakest spot"
      say: "And be most careful with the things that you know nothing about. On your own street you'd notice. Everywhere else, you're a tourist."
---
## Why

Wrong answers come in the same polished form as right ones. Checking everything takes too long, and checking nothing goes well until it doesn't.

```guess
q: "Which check tells you the most about a total that an AI calculated from 200 rows?"
options:
  - "Ask \"please double-check\""
  - "Let it write and run code or a formula, and compare with your own quick estimate"
  - "Read its explanation carefully"
answer: 1
why: "Code calculates the same way every time and can be inspected. Your estimate catches big mistakes. An explanation can be perfectly convincing and still belong to a wrong number."
```

## What

| Claim | Proof |
|---|---|
| A fact, a law, a price | Open the original source, check its date |
| A quote or a study | Find it. Does it exist, and does it say that? |
| A number | Recalculate with code, or estimate by hand |
| Code | Run it, with the difficult cases too |
| A summary | Read two sections of the original yourself |
| Advice | A second opinion; for health, law and money, a professional |

## How

**A good critic prompt:**

> Here is a plan. Act as someone who thinks it will fail. Give the three strongest reasons, each with what we'd see if you were right. Don't be polite.

**Ask for uncertainty that you can use:** "List every statement you aren't certain about, and how I could check each one."

**Sources:** a link isn't proof. Open it. Is it about the same thing, recent enough, and who wrote it?

## Gotcha

Two AIs that agree are not two independent witnesses. They learned from similar texts and may share the same mistake. Proof has to come from outside: a source, a calculation, a test.
