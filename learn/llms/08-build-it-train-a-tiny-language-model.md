---
title: "Build it: train a tiny language model"
module: 1
minutes: 14
keyidea:
  - "Training means: guess the next token, compare with the real one, adjust. Counting is the simplest version."
  - "A model learns the **patterns of its data**, including the mistakes and the prejudices."
  - "With too little context it's fluent for two words and nonsense after ten. More context is what large models add."
code:
  - title: "count your way to a language model"
    prompt: |
      Write `train(text)` so that it returns a dict: for every word, a dict of the words that followed it and how often. Then write `chance(model, word, nxt)`, which returns the probability (0 if it was never seen).
    starter: |
      def train(text):
          model = {}
          words = text.lower().split()
          return model

      def chance(model, word, nxt):
          return 0

      text = "good morning class good morning everyone good night"
      model = train(text)
      print(model)
      print(chance(model, "good", "morning"))
    solution: |
      def train(text):
          model = {}
          words = text.lower().split()
          for a, b in zip(words, words[1:]):
              following = model.setdefault(a, {})
              following[b] = following.get(b, 0) + 1
          return model

      def chance(model, word, nxt):
          following = model.get(word, {})
          total = sum(following.values())
          return following.get(nxt, 0) / total if total else 0

      text = "good morning class good morning everyone good night"
      model = train(text)
      print(model)
      print(chance(model, "good", "morning"))

      # let it talk
      word, line = "good", ["good"]
      for _ in range(5):
          if word not in model: break
          word = max(model[word], key=model[word].get)
          line.append(word)
      print(" ".join(line))
    tests: |
      m = train("good morning class good morning everyone good night")
      assert m.get("good") == {"morning": 2, "night": 1}, "After 'good' came 'morning' twice and 'night' once."
      assert abs(chance(m, "good", "morning") - 2/3) < 1e-9, "The chance of 'morning' after 'good' is 2 out of 3."
      assert chance(m, "good", "pizza") == 0, "A word that never followed has a chance of 0."
      assert chance(m, "elephant", "good") == 0, "An unknown word should give 0, not an error."
    hints:
      - "`zip(words, words[1:])` gives each word with the one after it."
      - "`model.setdefault(a, {})` returns the inner dict, and creates it if needed."
      - "The chance is that count divided by the sum of all counts for the word."
reasoning:
  - kind: concept
    prompt: "Your tiny model writes \"he is a doctor\" and \"she is a nurse\" far more often than the other way round. Why?"
    choices:
      - text: "The model has opinions."
        why: "It only has counts."
      - text: "The training text contained that pattern, and the model repeats it."
        correct: true
        why: "Large models learn it in the same way, less visibly. That's why you test for bias on your own cases."
      - text: "There's a bug in the code."
        why: "It counts correctly. The bias is in what it counted."
    takeaway: "A language model is a mirror of its text. Ask what it was shown."
video:
  why:
    - show: "Your phone keyboard"
      say: "Type, I'm on my, into your phone, and it suggests way. How does it know? It doesn't know anything. It's just seen those words together, over and over. Today, you're going to build that. In about ten lines."
  how:
    - show: "Just count"
      say: "Here's the simplest language model in the world. Read some text. For every word, write down which word came next, and how often. After good, morning came five times, and night came three times. That's training. We've trained it."
      points: ["After \"good\": morning 5, night 3", "Chance of morning: 5 in 8", "Chance of night: 3 in 8"]
    - show: "Then let it talk"
      say: "Now let it write. Start with a word, choose what usually comes next, then what usually comes after that. And it sounds almost like a sentence. For about four words. Then it wanders off, because it only remembers the last word."
    - show: "What the big ones do differently"
      say: "So what do the big ones do? They look back at thousands of words, not one. And they can't count, because nearly every long sentence is new. So they learn numbers, billions of them, that make good guesses for sentences nobody's ever written."
      points: ["One word back: count", "Thousands back: learn weights", "Same goal: predict the next one"]
    - show: "It is what it reads"
      say: "And notice something important. Your little model can only say what it read. If the text was rude, it's rude. If it's never seen Tamil, it can't say a word of it. The same is true for the big ones, just harder to see."
  recap:
    - show: "Now build it"
      say: "Go on, build it. Give it a paragraph that you like, and let it talk. It'll make you laugh, and you'll have understood something real."
---
## Why

"Trained on the internet" sounds mysterious. Building the smallest possible model shows what training is: turning text into numbers that predict what comes next.

```guess
q: "A model was trained by counting on: \"the cat sat. the cat ran. the dog sat.\" What does it think comes after \"the\"?"
options:
  - "cat, always"
  - "cat with a chance of 2 in 3, dog with 1 in 3"
  - "It can't know"
answer: 1
why: "\"the\" was followed by cat twice and dog once. A language model returns chances for every possible next word, not a single answer."
```

## What

A **bigram model** predicts the next word from the current word only:

```
P(next | current) = times "current next" appeared ÷ times "current" had a next word
```

**Loss** measures how surprised the model is by the real next word. Training makes this surprise smaller.

## How

| | Bigram model | Large language model |
|---|---|---|
| Looks at | 1 previous word | Up to the whole context window |
| Learns by | Counting | Adjusting weights with gradients |
| Unseen sentences | Helpless | Generalises from similar ones |
| Goal | Predict the next token | Predict the next token |

**Gradient descent** in one sentence: work out how each weight contributed to the error, and move each a tiny step in the direction that reduces it. Repeat for trillions of tokens.

## Gotcha

A model that has memorised its training text has a wonderful loss and is useless on new text. That's **overfitting**. Always judge on text it has never seen.
