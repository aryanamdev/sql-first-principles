---
title: "Build it: attention with numbers"
module: 1
minutes: 14
keyidea:
  - "Attention is a **weighted average**: each token mixes in information from the tokens it finds relevant."
  - "Relevance is query · key. **Softmax** turns those scores into weights that add up to 1."
  - "Several heads look for different things at once. In text generators, a token may only look **backwards**."
code:
  - title: "one step of attention"
    prompt: |
      Write `softmax(scores)` and `attend(query, keys, values)`. Return the mixed value as a list. You can skip the division by √size here.
    starter: |
      import math

      def softmax(scores):
          return scores

      def attend(query, keys, values):
          # 1. score each key  2. softmax  3. mix the values
          return values[0]

      keys   = [[4, 0], [1, 0], [0, 1]]     # trophy, bag, because
      values = [[1, 0], [0, 1], [0, 0]]
      print([round(w, 3) for w in softmax([4, 1, 0])])
      print([round(x, 3) for x in attend([1, 0], keys, values)])
    solution: |
      import math

      def softmax(scores):
          exps = [math.exp(s) for s in scores]
          total = sum(exps)
          return [e / total for e in exps]

      def attend(query, keys, values):
          scores = [sum(q * k for q, k in zip(query, key)) for key in keys]
          weights = softmax(scores)
          size = len(values[0])
          return [sum(w * v[i] for w, v in zip(weights, values)) for i in range(size)]

      keys   = [[4, 0], [1, 0], [0, 1]]     # trophy, bag, because
      values = [[1, 0], [0, 1], [0, 0]]
      print([round(w, 3) for w in softmax([4, 1, 0])])
      print([round(x, 3) for x in attend([1, 0], keys, values)])
    tests: |
      w = softmax([2, 2, 2])
      assert all(abs(x - 1/3) < 1e-9 for x in w), "Equal scores should give equal weights of 1/3."
      w = softmax([4, 1, 0])
      assert abs(sum(w) - 1) < 1e-9, "The weights should add up to 1."
      assert abs(w[0] - 0.936) < 0.001, "softmax([4, 1, 0]) should start with about 0.936."
      m = attend([1, 0], keys, values)
      assert abs(m[0] - 0.936) < 0.001 and abs(m[1] - 0.047) < 0.001, "The mix should be about [0.936, 0.047]: weight × value, added up for each position."
    hints:
      - "Softmax: `math.exp` of each score, divided by the sum of all of them."
      - "A score is the query times the key, number by number, added up."
      - "For each position `i`, add up `weight * value[i]` over all tokens."
reasoning:
  - kind: concept
    prompt: "You double the length of a prompt. Roughly what happens to the work done by plain attention?"
    choices:
      - text: "It doubles."
        why: "Each token does twice as much, and there are twice as many tokens."
      - text: "It becomes about four times as much."
        correct: true
        why: "Every token compares itself with all earlier tokens: n × n. Real systems use tricks to soften this, but length still costs."
      - text: "It stays the same."
        why: "Every extra token must be read and compared."
    takeaway: "Attention is a weighted average, and everyone looking at everyone costs n²."
video:
  why:
    - show: "A noisy dinner"
      say: "You're at a big family dinner. Fifteen people are talking. Someone says your name, and suddenly, you hear only them. The others are still there, but quieter. You've turned up one voice, and turned down the rest. That's attention. You do it all the time."
  how:
    - show: "Three little notes"
      say: "Every word carries three notes. One says, this is what I'm looking for. One says, this is what I've got. And one says, this is what I'll tell you if you pick me. We call them query, key and value."
      points: ["Query: what am I looking for?", "Key: what do I have?", "Value: what do I pass on?"]
    - show: "How well do they match?"
      say: "So the word it asks, is there something here that could be too big? The word trophy says, I'm a thing, I've got a size. Good match, high score. The word because says, no, not me. Low score."
    - show: "Turn scores into shares"
      say: "Now turn those scores into shares of one hundred percent. That's what softmax does. The highest gets most of it, but the others aren't thrown away. They just whisper."
      points: ["Scores: 4, 1, 0", "Shares: 94%, 5%, 2%", "They add up to 1"]
    - show: "Then mix"
      say: "And last, mix what they say, according to those shares. Mostly trophy, a little bag. And now the word it means something. It carries a bit of trophy inside. Do that many times over, in layers, and you've got a transformer."
  recap:
    - show: "Now do it with numbers"
      say: "You'll do this for one word in the exercise. Three numbers, some multiplying. When people say, attention, and it sounds like magic, you'll know that it's a weighted average."
---
## Why

The meaning of a word depends on the words around it. "Bank" next to "river" isn't "bank" next to "loan". The model needs a way for each token to collect what matters from the others.

```guess
q: "The scores for three tokens are 2, 2 and 2. Which weights does softmax give them?"
options:
  - "One third each"
  - "2, 2 and 2"
  - "The first gets everything"
answer: 0
why: "Softmax looks at differences between scores. If all are equal, attention is spread evenly. It adds up to 1, so 0.33 each."
```

## What

For one token:

1. **Score** every visible token: query · key.
2. Divide by √(size of the key), which keeps scores from growing too large.
3. **Softmax**: `weight_i = e^score_i / sum(e^score)`.
4. **Mix**: the sum of weight × value.

```
"it"   scores:  trophy 4.0   bag 1.0   because 0.0
       weights: 0.936        0.047     0.017
```

## How

- **Heads:** several attentions run side by side with different learned queries and keys. One may follow grammar, another names.
- **Layers:** the output of one round is the input of the next, so later layers combine richer meanings.
- **Masking:** when generating, a token may only look at itself and earlier ones. Otherwise training would show it the answer.
- **Cost:** each token looks at all earlier ones, so work grows with the **square** of the length. That's one reason why long contexts are expensive.

## Gotcha

High attention weight isn't an explanation. It shows what was mixed in at one place in one layer, not why the model gave an answer. Be careful with colourful attention pictures that claim more.
