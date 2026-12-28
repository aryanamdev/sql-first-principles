---
title: "Predicting the next token"
module: 1
minutes: 11
keyidea:
  - "A language model does one thing: given the text so far, it gives a **probability for each possible next token**."
  - "**Attention** lets each token look at the others and decide which matter for its meaning here."
  - "**Training** sets the model's numbers. **Inference** only uses them. **Hallucination** is fluent guessing where knowledge is missing."
reasoning:
  - kind: concept
    prompt: "You ask a model, with no search tool, for three research papers on a narrow topic. It gives titles, authors and years that look perfect. Two don't exist. Why?"
    choices:
      - text: "It's copying from a bad website."
        why: "Nothing was looked up. The text was generated."
      - text: "It produced what a citation on this topic usually looks like, and had no reliable memory of the exact papers."
        correct: true
        why: "Format is easy to learn from millions of examples. A rare, exact fact is not. The form can be perfect while the content is invented."
      - text: "It's trying to deceive you."
        why: "It generates likely text. There's no check for truth inside that step."
    takeaway: "Fluent is about form. True needs a source."
video:
  why:
    - show: "Finish my sentence"
      say: "I'd like a cup of. You've already finished it, haven't you? You said tea, or coffee. You didn't say giraffe. You weren't thinking hard. You've just heard a lot of sentences. That's what a language model does. All of it. It finishes sentences."
    - show: "How can that be enough?"
      say: "And you might think, surely that can't be enough. But try to finish this one. The murderer is. To get that right, you'd have to have understood the entire book. So a machine that's pushed to be really good at guessing the next word, is pushed to pick up an awful lot along the way."
  how:
    - show: "One word, then again"
      say: "So how does it write a whole page? One piece at a time. It looks at everything so far, and gives a score to every possible next piece. One's chosen. It's added to the end. And then it begins all over again, with a slightly longer text."
      points: ["Read everything so far", "Score every possible next token", "Choose one, add it", "Repeat"]
    - show: "Who's \"it\"?"
      say: "Now, take this sentence. The trophy didn't fit in the bag, because it was too big. What was too big? The trophy. You knew at once. The model has to work out which words belong together. So every word gets to look back at the others and ask, who here matters to me? That's attention."
      points: ["\"it\" looks at: trophy, bag", "Trophy matters most", "So \"it\" means the trophy"]
    - show: "School, and then work"
      say: "Then two words that you'll hear all the time. Training is school. It reads an enormous amount, guesses the next word, gets it wrong, and its numbers are adjusted a tiny bit. Billions of times. And inference is work. You ask, it answers, and nothing inside it changes."
      points: ["Training: read, guess, adjust, repeat", "Inference: just use it", "It doesn't learn from your chat"]
    - show: "Then it learns some manners"
      say: "Straight out of school, it only continues text. Ask it a question, and it might answer with three more questions, like an exam paper. So there's a second stage, where it's shown good answers, and people's preferences. That's when it becomes helpful."
    - show: "Why it makes things up"
      say: "And now you can see why it makes things up. It's built to give a likely next word. If it knows, the likely word is the true one. And if it doesn't know, there's still a likely word. It comes out in the same confident voice. It isn't lying. It's finishing the sentence."
  recap:
    - show: "Be careful with the details"
      say: "So where should you be most careful? Exact things. Names, dates, page numbers, quotes, links. They're easy to make sound right, and hard to get right. Check those, always."
    - show: "It isn't a search engine"
      say: "And don't think of it as a library, where it goes and looks something up. Unless you give it the page, it's working from memory. And we all know how memory is."
---
## Why

"Will it be right?" is the question that everybody working with models has to answer. You can't answer it without knowing what the model is actually doing.

```guess
q: "\"I poured water from the jug into the glass until **it** was full.\" What does \"it\" mean, and what must a model do to know that?"
options:
  - "The glass: it has to connect \"it\" with the right earlier word"
  - "The jug: it's the first object"
  - "Nobody can tell"
answer: 0
why: "You know that glasses fill up when poured into. Attention lets the model link \"it\" to \"glass\" by weighing the words around it."
```

## What

At each step, the model turns the text so far into a probability for each token:

```
"I'd like a cup of"  →   tea 0.46   coffee 0.41   water 0.05   ...   giraffe 0.0000001
```

(Illustrative numbers.) One token is chosen and added, and the whole thing repeats.

**Attention, intuitively.** Each token produces three things:

- a **query**: what am I looking for?
- a **key**: what do I offer?
- a **value**: what do I pass on if I'm chosen?

A token compares its query with the keys of the tokens it can see (in these models, itself and the ones before it), and mixes their values according to how well they match. In "The trophy didn't fit in the bag because it was too big", later words can use that to connect "it" with "trophy". Many attention "heads" do this in parallel, over many layers. This design is the **transformer** (2017).

## How

| Stage | What happens |
|---|---|
| **Pretraining** | Predict the next token over a huge amount of text; adjust the weights after each batch |
| **Post-training** | Learn from example answers, human or AI preferences, and tasks that can be checked |
| **Inference** | Weights are fixed; the model only reads your text and generates |

A chat model doesn't learn from your conversation while you use it. It seems to remember because the earlier messages are sent again each time.

**Why hallucinations happen:** the model is trained to produce likely text, and a plausible invention can be more likely than "I don't know". It's most common with rare facts, exact citations, recent events and questions with a false assumption built in.

**What reduces it:** give it the source text, let it use search or tools, explicitly allow "I don't know", ask for quotes you can check, and verify what matters.

## Gotcha

Confident wording is not evidence. The tone comes from the style the model learned, not from how sure it should be. Asking "are you sure?" can make it change a correct answer too.
