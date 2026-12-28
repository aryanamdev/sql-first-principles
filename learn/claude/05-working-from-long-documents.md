---
title: "Working from long documents"
module: 1
minutes: 12
keyidea:
  - "Give it the source, put long text **first** and the question **last**, and ask for answers from the source only."
  - "Ask for **quotes with places** (page, section), so you can check in seconds."
  - "Say what to do if it isn't there. \"Not in the document\" is a good answer."
labs:
  - title: "questions to a contract"
    prompt: |
      You've got a 40-page rental contract and want to know the notice period and any fees when you move out. Write the prompt. Use `[contract]` where the text would go.
    starter: |
      [contract]

      What about moving out?
    solution: |
      <contract>
      [contract]
      </contract>

      Answer using only the contract above.
      1. What is the notice period for the tenant?
      2. Which fees or deductions apply when moving out?
      For each answer, quote the exact sentence and give the section number. If the contract doesn't say, write "not in the contract".
    weak: |
      When moving out, tenants usually need to give 30 days' notice, leave the flat clean and return the keys. The deposit is normally paid back within a few weeks. Check your contract for details.
    strong: |
      1. Notice period: two months, in writing. "The Tenant shall give no less than two (2) months' written notice." (Section 14.1)

      2. Fees when moving out:
      - Painting: one month's rent is deducted. "One month's rent shall be deducted towards painting charges upon vacating." (Section 17.3)
      - Cleaning fee: not in the contract.
    checks:
      - label: "Puts the contract before the questions"
        test: "\\[contract\\][\\s\\S]*(notice|fee|moving out|move out)"
      - label: "Asks about notice and about fees"
        test: "(notice[\\s\\S]*(fee|charge|deduct|cost))|((fee|charge|deduct|cost)[\\s\\S]*notice)"
      - label: "Limits it to the document"
        test: "only (the |this )?(contract|document|text)|using only|based only|from the contract"
      - label: "Asks for quotes or section numbers"
        test: "quote|section|page|clause|exact (sentence|words)"
      - label: "Says what to do if it isn't there"
        test: "(not in the|doesn.t say|does not say|isn.t (there|in)|not mentioned|if (it|the contract|there).*(say|write|tell))"
reasoning:
  - kind: ai
    prompt: "You asked for quotes. The answer says: \"Pets are allowed (Section 9)\". There's no quote, and Section 9 is about parking. What do you do?"
    choices:
      - text: "Accept it. Section numbers get mixed up."
        why: "The answer itself may be invented as well."
      - text: "Search the document for \"pet\" yourself, and check the other answers more carefully too."
        correct: true
        why: "One wrong reference shows that this answer wasn't taken from the text. Your trust in the rest should drop."
      - text: "Ask \"are you sure?\"."
        why: "It may simply say yes, or change a correct answer. The document decides."
    takeaway: "An answer that you can't trace to a line in the source is only a guess."
video:
  why:
    - show: "The student who didn't read it"
      say: "You know that kind of answer in class. Very confident, very general, and you can tell in ten seconds that he hasn't read the book. If you don't give the model the text, that's what you get. If you do give it the text, make it prove that it read it."
  how:
    - show: "Put the book on the table"
      say: "So first, give it the actual document. Don't ask, what's usually in a rental contract? Ask, what's in this one? The first answer's a guess about the world. The second one, you can check."
    - show: "Text first, question last"
      say: "And with something long, put the text at the top, and your question underneath. It's like when you're reading for an exam. You remember the question best if it's the last thing that you heard."
      points: ["Top: the document", "Bottom: your question", "Works better with long texts"]
    - show: "Show me where"
      say: "Then ask for the place. Quote the sentence, and tell me the section. Now you don't have to read forty pages to check it. You read one line. And if the quote isn't there, you've caught it."
      points: ["Quote the exact sentence", "Give the section or page", "You check one line, not 40 pages"]
    - show: "Let it say no"
      say: "And give it a way out. If it isn't in the document, say so. That sounds like a tiny thing. But without it, you're asking somebody who hates to disappoint you, for something that isn't there."
  recap:
    - show: "Trust, and look it up"
      say: "Then really do check two or three of those quotes. Not all of them. If those are right, you can relax a little. If one's wrong, look at everything."
---
## Why

Reading a 60-page contract takes hours. A model does it in seconds, and it can also miss something or mix it with what contracts usually say. You need its speed **and** a way to check it.

```guess
q: "You ask about the notice period in your contract, but forget to attach it. What will you probably get?"
options:
  - "An error message"
  - "Either a request for the document, or a general answer such as \"usually 30 days\""
  - "The right answer"
answer: 1
why: "Good models often notice that something is missing. But a general answer can sound as if it came from your contract. Always check that the answer points to a place in your text."
```

## What

A solid pattern:

```xml
<document>
... the full text ...
</document>

Using only the document above:
1. What is the notice period?
2. For each answer, quote the exact sentence and give the section number.
3. If the document doesn't say, write "not in the document".
```

## How

- **Quotes first:** for long texts, ask it to collect the relevant quotes and then answer from them.
- **One question at a time** for important points. Ten questions at once get ten shallow answers.
- **Ask what's unusual:** "Which clauses are worse for the tenant than usual, and why?" Then get the important ones checked by an expert.
- **Tables and scans:** check numbers against the original. Reading errors happen.
- **Several documents:** label each one, and ask which one a statement comes from.

## Gotcha

A summary leaves things out, that's its job. If a missing detail could hurt you (a deadline, a fee, a penalty), ask for exactly that, and don't rely on the summary.
