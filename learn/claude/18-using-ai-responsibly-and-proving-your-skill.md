---
title: "Using AI responsibly, and proving your skill"
module: 6
minutes: 11
keyidea:
  - "Paste only what you're **allowed** to share. Remove names and secrets, and know your organisation's rules."
  - "Be **open** about AI help where it matters: exams, applications, publications, work that others rely on."
  - "Employers look for **judgement**. Show how you framed, checked and decided, not only the result."
labs:
  - title: "a story for your interview"
    prompt: |
      Write a short story (5 to 8 sentences) about a time when an AI or another tool gave you something wrong: what you asked for, what was wrong, how you noticed, and what you did. If nothing comes to mind, use a mistake from one of the lessons here.
    starter: |
      I use AI a lot and it helps me be productive.
    solution: |
      I asked an AI for a query that shows revenue per customer. The result looked fine, but the total was 14% higher than in our finance report. I noticed it because I always compare one number with a second source. The query joined orders with payments and with items, so orders with two payments were counted twice. I summed the items per order first and then joined, and the total matched. Since then, I write down the expected number of rows before I run a join.
    weak: |
      Interviewer: "Mm-hm. And can you give me an example?"
    strong: |
      Interviewer: "I like that you compared it with a second source. What would you have done if finance had been wrong?"

      (That's a good sign. You're now talking about your judgement, not about the tool.)
    checks:
      - label: "Says what you asked for"
        test: "asked|wanted|needed|used (it|ai|an ai|claude)|requested|prompt"
      - label: "Says what was wrong"
        test: "wrong|mistake|incorrect|higher|lower|twice|missing|invented|didn.t (match|exist|work)|bug|error|double"
      - label: "Says how you noticed"
        test: "notic|compar|check|test|realis|realiz|saw|spotted|because (the|it|i)"
      - label: "Says what you did or changed"
        test: "fixed|changed|corrected|since then|instead|now i|rewrote|so i|decided|matched"
reasoning:
  - kind: frame
    prompt: "A friend wants to put \"expert in AI tools\" on their CV. What would impress an interviewer more?"
    choices:
      - text: "A list of all the tools they've tried."
        why: "Anyone can open an account."
      - text: "One project with the question, the AI's mistake they caught, how they checked it, and what they decided."
        correct: true
        why: "It shows judgement that can be discussed. Tools change every year. This doesn't."
      - text: "A certificate from a one-hour course."
        why: "Nice, but it proves attendance, not ability."
    takeaway: "Use it openly, check it honestly, and be the person who can explain the result."
video:
  why:
    - show: "Would you say it out loud?"
      say: "Here's a simple test for nearly everything in this lesson. Would you be comfortable if the other person knew? The customer whose message you've pasted. The teacher who's marking your essay. The colleague who trusts your numbers. If you'd rather that they didn't find out, stop for a moment."
  how:
    - show: "Whose secret is it?"
      say: "First, other people's things. A salary list, a medical letter, a customer's address. They aren't yours to pass on, not even to a machine. Often you don't need them. Replace the names with A and B, and you'll get exactly the same help."
      points: ["Remove names and numbers", "Never paste passwords or keys", "Know your company's rules"]
    - show: "Say when it helped"
      say: "Then, honesty. In an exam, the rules decide, and if they say no, it's no. At work, it's mostly fine, as long as you stand behind it. But if someone's relying on it, tell them what's been checked, and what hasn't. That builds more trust than pretending."
    - show: "Fair to everybody"
      say: "And think about the people at the other end. If it helps to choose who gets an interview, or a loan, then a person has to look, and has to be able to explain why. Sorry, the computer said so, isn't a reason."
    - show: "So how do you stand out?"
      say: "Now, the question that everybody has. If anyone can make a nice looking report, how do I show that I'm good? Show your thinking. Here's the question that I asked. Here's where the AI was wrong, and how I noticed. Here's what I decided. Nobody can fake that in an interview."
      points: ["The question you framed", "The mistake you caught", "The decision you made", "What you'd do differently"]
  recap:
    - show: "Keep a small diary"
      say: "So keep a little diary. Once a week, write down one time when the AI was wrong, and how you noticed. After three months, you'll have twelve stories. That's the best interview preparation I know."
    - show: "You're ready"
      say: "That's the end of this course. You can brief it, you can check it, you can build with it, and you know where to be careful. Now go and use it on something that you care about. And keep your name on it."
---
## Why

The same tool can save you hours or cost you your reputation. Most trouble comes from three things: sharing what wasn't yours, hiding the help where it mattered, and passing on something unchecked.

```guess
q: "You want help with a reply to an angry customer. What do you paste?"
options:
  - "The whole conversation, with name, phone number and order history"
  - "The message, with the name and phone number removed, and the facts that matter"
  - "Nothing, that's always forbidden"
answer: 1
why: "The model needs the problem, not the person. If your organisation has an approved tool and clear rules, follow those. If you don't know the rules, ask."
```

## What

| Situation | Good practice |
|---|---|
| Exams, assignments | The course rules decide. If unclear, ask before, not after |
| Job application | Use it to improve your text, not to invent experience |
| Work documents | You're responsible for every sentence and number |
| Code | Same review, tests and licence rules as for any code |
| Decisions about people | A person decides and can explain it |
| Images, voices of real people | Not without their consent |

## How

**Before you paste:** is it mine, is it needed, can I remove the names, is this tool allowed for it?

**A line that builds trust:** "Drafted with AI. I checked all the figures against the export. The forecast is an estimate."

**Showing your skill:** a portfolio that shows the way you got there.

> **Question:** are deliveries getting slower?
> **AI's mistake:** it averaged all cities together, which hid the new store.
> **How I noticed:** the total didn't fit with what the riders said, so I split it by store.
> **Decision:** more riders at one store, instead of a new app.

That's exactly what the job simulations and your proof-of-work page here are for.

## Gotcha

Programs that claim to detect AI text make mistakes in both directions, and accuse people who wrote everything themselves, particularly when English isn't their first language. Don't use them as proof against somebody. For your own work, drafts and notes show how it came about.
