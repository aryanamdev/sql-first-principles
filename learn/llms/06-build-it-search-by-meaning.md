---
title: "Build it: search by meaning"
module: 0
minutes: 14
keyidea:
  - "Texts become vectors. **Cosine similarity** compares their directions and ignores their length."
  - "Search by meaning is: embed everything once, embed the question, return the closest."
  - "It finds paraphrases that keywords miss, and it can't tell \"approved\" from \"not approved\"."
code:
  - title: "find the closest article"
    prompt: |
      Write `cosine(a, b)` and `search(question, articles, k)`. `articles` is a list of `(title, vector)`. Return the titles of the `k` most similar, best first.
    starter: |
      import math

      def cosine(a, b):
          return 0.0

      def search(question, articles, k=2):
          return []

      articles = [
          ("Refund delays",  [0.9, 0.1, 0.0]),
          ("Opening hours",  [0.0, 0.2, 0.9]),
          ("Change address", [0.1, 0.9, 0.2]),
      ]
      question = [1.8, 0.3, 0.1]      # "my money hasn't come back"
      print(search(question, articles))
    solution: |
      import math

      def cosine(a, b):
          dot = sum(x * y for x, y in zip(a, b))
          return dot / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)))

      def search(question, articles, k=2):
          ranked = sorted(articles, key=lambda t: cosine(question, t[1]), reverse=True)
          return [title for title, _ in ranked[:k]]

      articles = [
          ("Refund delays",  [0.9, 0.1, 0.0]),
          ("Opening hours",  [0.0, 0.2, 0.9]),
          ("Change address", [0.1, 0.9, 0.2]),
      ]
      question = [1.8, 0.3, 0.1]      # "my money hasn't come back"
      print(search(question, articles))
    tests: |
      assert abs(cosine([1, 0], [10, 0]) - 1) < 1e-9, "[1,0] and [10,0] point the same way, so cosine should be 1. Did you divide by both lengths?"
      assert abs(cosine([1, 0], [0, 1])) < 1e-9, "[1,0] and [0,1] have nothing in common, so cosine should be 0."
      assert search(question, articles, 1) == ["Refund delays"], "The best match should be ['Refund delays']."
      assert search(question, articles, 3) == ["Refund delays", "Change address", "Opening hours"], "Sort from most to least similar."
    hints:
      - "The top of the formula: `sum(x * y for x, y in zip(a, b))`."
      - "A length is `math.sqrt(sum(x * x for x in a))`."
      - "`sorted(articles, key=..., reverse=True)[:k]`, then keep only the titles."
reasoning:
  - kind: better
    prompt: "Customers search for order numbers like \"KX-20914\", and search by meaning returns the wrong orders. What is the best fix?"
    choices:
      - text: "Use a larger embedding model."
        why: "Order numbers have no meaning to embed. Similar-looking codes still land near each other."
      - text: "Use keyword or exact search for codes, and combine it with search by meaning."
        correct: true
        why: "Exact things need exact matching. Most real systems run both and merge the results."
      - text: "Lower the similarity cut-off."
        why: "You'd get more wrong orders."
    takeaway: "Search by meaning for ideas, by keyword for names and codes."
video:
  why:
    - show: "Pointing at the same star"
      say: "Two people are standing in a field, both pointing at the same star. One of them has long arms, the other has short arms. Does that matter? No. You look at the direction. That's how we compare meanings, too."
  how:
    - show: "A text becomes an arrow"
      say: "Every piece of text turns into an arrow, in a space with hundreds of directions. Refund's delayed, and, my money hasn't come back, point nearly the same way. Your store's opening hours point somewhere else entirely."
      points: ["Same direction: close to 1", "Nothing in common: close to 0", "Length doesn't matter"]
    - show: "One small formula"
      say: "To compare two arrows, we multiply them number by number, add it all up, and divide by how long they are. You learned that at school, and probably wondered what it was for. It was for this."
    - show: "Do the slow part once"
      say: "You turn all your articles into arrows once, at night, and save them. When someone asks something, you make just one new arrow, and look for the nearest ones. That's why it's quick."
      points: ["Once: embed every document", "Per question: embed one text", "Return the nearest"]
    - show: "Where it falls over"
      say: "But it's rather bad at the word not. The refund was approved. The refund was not approved. To this map, those are neighbours. So never let it decide something important on its own."
  recap:
    - show: "Now build it"
      say: "In the exercise you'll write the comparison and the search. Tiny arrows, with three numbers each. A real one has more numbers, and that's the only difference."
---
## Why

Keyword search fails when people use other words than your documents do. "My money hasn't come back" shares no word with "Refund delays". Embeddings compare meaning instead.

```guess
q: "Vectors `[1, 0]` and `[10, 0]` have which cosine similarity?"
options:
  - "0.1, because one is ten times longer"
  - "1, because they point the same way"
  - "10"
answer: 1
why: "Cosine similarity divides by the lengths, so only the direction counts. A long article and a short question about the same thing can still match."
```

## What

```
cosine(a, b) = (a · b) / (|a| × |b|)

a · b = a1·b1 + a2·b2 + ...        |a| = √(a1² + a2² + ...)
```

| Value | Meaning |
|---|---|
| near 1 | Same direction, similar meaning |
| near 0 | Unrelated |
| negative | Opposite direction, rare in practice |

## How

1. Split documents into passages and embed each **once**.
2. Store the vector next to the text.
3. Embed the question with the **same** model. Vectors from different models can't be compared.
4. Return the top few by similarity.

With a few thousand passages, comparing with every one is fast enough. With millions, use an index (such as HNSW in `pgvector`) that finds *almost* the nearest ones much faster.

Combine it with keyword search for names, codes and exact phrases.

## Gotcha

There's no universal "good" score. With one model, 0.8 is an excellent match, with another it's ordinary. Look at real questions and choose the cut-off from those.
