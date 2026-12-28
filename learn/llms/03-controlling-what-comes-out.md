---
title: "Controlling what comes out"
module: 2
minutes: 10
keyidea:
  - "**Temperature** changes how adventurous the choice of the next token is. Low is steady, high is varied. Neither makes it truer."
  - "The **context window** is everything the model can see at once. What isn't in it doesn't exist for the model."
  - "A good **prompt** gives the task, the context, the format and an example, and says what to do when unsure."
reasoning:
  - kind: better
    prompt: "A model labels support messages as \"refund\", \"delivery\" or \"other\". Results vary, and it sometimes writes whole sentences. What helps most?"
    choices:
      - text: "Raise the temperature so that it considers more options."
        why: "More variety is the opposite of what you want here."
      - text: "Define each label in a line, give an example for each, ask for exactly one word from the list, use a low temperature, and test on 50 real messages."
        correct: true
        why: "Clear definitions remove the confusion, the format fixes the sentences, and the test tells you whether it worked."
      - text: "Add \"please be accurate\" to the prompt."
        why: "It has no information about what accurate means here."
    takeaway: "If a new colleague couldn't do it from your instructions, improve the instructions."
video:
  why:
    - show: "Ask twice, get two answers"
      say: "You ask a question, and get a nice answer. You ask exactly the same thing again, and it's different. Did it change its mind? No. Remember, it has a list of likely next words, and one of them is picked. There's a small bit of chance in there."
  how:
    - show: "How adventurous should it be?"
      say: "You can often control that. Think of ordering at your favourite restaurant. Turn it down, and you'll have the usual, every time. Turn it up, and you'll try something new, and sometimes you'll regret it. That's called temperature."
      points: ["Low: the usual, steady", "High: varied, sometimes odd", "Neither one means more correct"]
    - show: "Its desk"
      say: "Next, imagine that it works at a desk. Everything it can use has to be on that desk. Your question, the earlier messages, the document you gave it. If it isn't on the desk, it doesn't exist. And when the desk is full, something has to go."
      points: ["Instructions", "The conversation so far", "Documents you add", "The answer it's writing"]
    - show: "A bigger desk isn't a tidier desk"
      say: "Desks are huge now. You can put several books on one. But you know what it's like, trying to find a single line in a pile of paper. Give it the three pages that matter, and it'll often do better than with all three hundred."
    - show: "Brief it like a new colleague"
      say: "And how do you ask? Think of a bright new colleague, on her first morning. She's quick, and she knows nothing about your company. You wouldn't just say, write the email. You'd say who it's for, what happened, how long it should be. And you'd show her one that you liked."
      points: ["What to do, and why", "What she needs to know", "What it should look like", "One good example", "What to do if unsure"]
    - show: "Rules that stay"
      say: "There are two kinds of notes. What you ask right now. And the house rules, that stay the whole time. You're helping customers of a bank, be brief, never give investment advice. That's the system prompt. It guides it strongly. But it's not a locked door, so don't hide anything secret in there."
    - show: "Say what you want"
      say: "One small tip that works. Say what you'd like, not only what you don't. If I tell you, don't think of an elephant, well. Rather than, don't be so long, say, three sentences."
  recap:
    - show: "Change one thing at a time"
      say: "If it isn't working, don't rewrite the whole lot. Change one thing. Try it on ten examples, not on one. One good answer might just be luck."
    - show: "If a person couldn't do it"
      say: "And a good test. Show your prompt to somebody who doesn't know the project. If they'd have to ask you three questions, then the model would need to ask them too. And very often, it won't ask. It'll guess."
---
## Why

The same model can be excellent or useless depending on what you give it. Many quality problems in practice are missing context or unclear instructions, not a weak model.

```guess
q: "You paste a 300-page manual and ask one question about page 212. What usually gives the better answer?"
options:
  - "The complete manual, because more is always better"
  - "The relevant pages only"
  - "No manual, the model knows it anyway"
answer: 1
why: "Irrelevant text costs money and distracts. If you don't know which pages matter, search for them first."
```

## What

**Sampling:** how one token is chosen from the probabilities.

- **Temperature** near 0 almost always takes the most likely token. Higher values flatten the probabilities.
- **Top-p** considers only the smallest set of tokens whose probabilities add up to `p`.
- Some newer models limit or fix these settings, so check the documentation of the one you use.

| Task | Start with |
|---|---|
| Extracting data, classifying | Low temperature |
| Drafting, brainstorming | Medium or higher |

**Context window:** the maximum number of tokens the model can work with at once, usually counting both input and output. It includes the system prompt, the conversation, documents and tool results.

**System prompt:** instructions from the application that apply to the whole conversation.

## How

**Weak**

> Write a reply to this customer.

**Better**

> You answer customers of a grocery app.
>
> **Task:** reply to the message below. The customer is upset about a late order.
> **Facts you may use:** order 4412, promised 18:10, arrived 18:55, ₹50 credit already added.
> **Style:** at most 4 sentences, warm, no excuses, no promises about the future.
> **If a fact is missing,** say that a colleague will check. Don't guess.
>
> **Example of a good reply:** "Hi Meera, your order came 45 minutes late, and I'm sorry..."

Habits that help:

1. Separate instructions from data with headings or tags.
2. Ask for a fixed format (JSON with named fields) if a program will read it, and validate it.
3. For hard problems, let it reason first and answer after.
4. Keep a small set of test inputs, and run them after every change.

## Gotcha

Temperature 0 is not a guarantee of identical answers, and it's certainly not a guarantee of correct ones. It makes the model repeat its most likely answer, including its most likely mistake.
