---
title: "Text as numbers: tokens and embeddings"
module: 0
minutes: 9
keyidea:
  - "A model never sees letters or words. It sees **tokens**: pieces of text, each with a number."
  - "An **embedding** turns a token or a text into a list of numbers, so that similar meanings land close together."
  - "Tokens decide **cost and length limits**. Embeddings make **search by meaning** possible."
reasoning:
  - kind: concept
    prompt: "A model often gets \"how many letters are in this word?\" wrong, though it writes fluently. What is the best explanation?"
    choices:
      - text: "It wasn't trained on enough text."
        why: "It has seen the words countless times. The form it receives is the issue."
      - text: "It receives tokens, not letters. The letters inside a token aren't directly visible to it."
        correct: true
        why: "It can learn some spellings indirectly, but counting letters is not what its input shows. Asking it to write the letters out one by one, or to use code, works much better."
      - text: "It's bad at all language tasks."
        why: "It's very good at most of them."
    takeaway: "Know what the model actually sees, and its odd mistakes stop being odd."
video:
  why:
    - show: "How many r's in strawberry?"
      say: "There's a famous joke. A computer that can write you a poem about the sea, in seconds, couldn't tell you how many times the letter R appears in strawberry. How can it be so clever, and so silly? Because it never saw the letters."
    - show: "It sees something else"
      say: "You see letters. It sees something more like Lego. Little pieces of text, glued together. And each piece is only a number. So asking it about letters is a bit like asking you how many brush strokes there are in a word you've just read."
  how:
    - show: "Chopping it up"
      say: "So the first thing that happens is chopping. Common words stay whole. Rare ones get broken into pieces. A long word might become three. Each piece is called a token, and each has a number in a very long list."
      points: ["\"the\" → one token", "\"unbelievable\" → maybe three", "Then each piece becomes a number"]
    - show: "Why you should care"
      say: "Why should you care? Because you pay by the token. And there's a limit to how many fit. In English, it's somewhere between half and three quarters of a word for each. In Hindi, or Tamil, the same sentence can take more of them, so it can cost more. That's worth knowing before you build something for everybody."
    - show: "A map of meaning"
      say: "Now the beautiful part. A number like four thousand and twelve doesn't mean anything. So each one's turned into a place on a map. Not a map with two directions, but with hundreds. And things that mean something similar end up near each other."
      points: ["King near queen", "Chai near coffee", "Chai far from carburettor"]
    - show: "How did it learn the map?"
      say: "Who drew that map? Nobody. It came from reading. If two words keep turning up in the same sort of sentence, they drift closer together. I'll have a cup of tea. I'll have a cup of coffee. After a few billion sentences, it's a surprisingly good map."
    - show: "Search without the right words"
      say: "And you can use this straight away. Put your help articles on that map. Somebody types, my money hasn't come back. Not one article uses those words. But the one about refund delays is just around the corner. That's search by meaning."
      points: ["Question → a point on the map", "Find the nearest articles", "No shared words needed"]
  recap:
    - show: "Near isn't the same as true"
      say: "Just remember what near means. It means, talks about similar things. I love this phone, and, I hate this phone, are very close together. Same subject. Opposite opinion."
    - show: "Try it with your own name"
      say: "Find a tokenizer online, and type in your own name. See how many pieces you're made of. It's oddly personal."
---
## Why

Models do arithmetic, so text has to become numbers. How that is done explains many things that otherwise look strange: odd spelling mistakes, prices per token and search that finds what you meant.

```guess
q: "Which sentence probably uses the most tokens?"
options:
  - "\"The cat is on the mat.\""
  - "\"Antidisestablishmentarianism in Thiruvananthapuram.\""
  - "\"How are you today?\""
answer: 1
why: "It has the fewest words, but long rare words and names get cut into many pieces. Common short words are usually one token each."
```

## What

**Token:** a piece of text from a fixed vocabulary, often tens or hundreds of thousands of pieces. Most tokenizers are built by repeatedly merging the pairs that appear together most often (**byte pair encoding**).

```
"Refund not received"  →  ["Ref", "und", " not", " received"]  →  [6181, 1263, 539, 4036]
```

(An illustration. Every model family splits differently.)

Rule of thumb for English: 1 token is roughly half to three quarters of a word, depending on the model's tokenizer. Code, numbers and many Indian languages use more tokens for the same content.

**Embedding:** a list of numbers, often several hundred to a few thousand, that places a piece of text in a space where direction and distance carry meaning.

## How

**Similarity** is usually measured by the angle between two vectors, the **cosine similarity**:

```python
import numpy as np

def cosine(a, b):
    return a @ b / (np.linalg.norm(a) * np.linalg.norm(b))
```

Near 1 means the same direction (similar), near 0 unrelated.

**Search by meaning**

1. Turn each document into an embedding once, and store it.
2. Turn the question into an embedding with the **same model**.
3. Return the documents with the highest similarity.

There are two related uses of the word. Inside a language model, each token starts as an embedding and changes with its context. A separate **embedding model** gives one vector for a whole passage, and that's the one you use for search.

## Gotcha

Similar is not the same as relevant, or true. "The refund was approved" and "The refund was not approved" have very similar embeddings. For exact things such as order numbers, names and codes, ordinary keyword search is better. Many systems use both.
