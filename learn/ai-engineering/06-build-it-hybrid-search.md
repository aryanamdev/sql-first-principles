---
title: "Build it: hybrid search"
module: 0
minutes: 13
keyidea:
  - "Keyword search finds exact words, vector search finds meaning. Each misses what the other finds."
  - "**Reciprocal rank fusion** combines ranked lists using positions only, so you never compare unlike scores."
  - "Then **rerank** the best 20 to 50 with a more precise model, and pass on only a few."
code:
  - title: "combine two rankings"
    prompt: |
      Write `rrf(lists, k=60)`. Each list contains document ids, best first. Return all ids sorted by their combined score, best first. If scores are equal, sort by id.
    starter: |
      def rrf(lists, k=60):
          scores = {}
          return []

      keyword = ["form-12b", "form-12c", "tax-faq"]
      meaning = ["marriage-leave", "tax-faq", "form-12b"]
      print(rrf([keyword, meaning]))
    solution: |
      def rrf(lists, k=60):
          scores = {}
          for ranking in lists:
              for place, doc in enumerate(ranking, start=1):
                  scores[doc] = scores.get(doc, 0) + 1 / (k + place)
          return sorted(scores, key=lambda d: (-scores[d], d))

      keyword = ["form-12b", "form-12c", "tax-faq"]
      meaning = ["marriage-leave", "tax-faq", "form-12b"]
      print(rrf([keyword, meaning]))
    tests: |
      assert rrf([["a", "b"], ["b", "c"]])[0] == "b", "'b' is in both lists, so it should come first."
      assert rrf([["a"], ["c", "b"]]) == ["a", "c", "b"], "'a' and 'c' are both first once, so they tie and are sorted by id. 'b' comes last."
      assert rrf([keyword, meaning])[:2] == ["form-12b", "tax-faq"], "The two documents found by both searches should come first."
      assert rrf([]) == [], "No lists give no results."
    hints:
      - "`enumerate(ranking, start=1)` gives you each document with its place."
      - "Add `1 / (k + place)` to the document's score."
      - "Sort by `(-score, id)`: highest score first, then alphabetically."
reasoning:
  - kind: bug
    prompt: "A team normalises both scores to 0 to 1 and adds them. Results get worse whenever the vector scores all lie between 0.71 and 0.74. Why?"
    choices:
      - text: "Vector search is broken."
        why: "The order may be excellent. The numbers just lie close together."
      - text: "After stretching to 0 to 1, tiny differences look huge, and the two scales still mean different things. Combining ranks avoids both problems."
        correct: true
        why: "Rank fusion needs no scaling and no tuning per question, which is why it's such a good default."
      - text: "They should multiply instead of adding."
        why: "That still mixes two scales that can't be compared."
    takeaway: "When scores can't be compared, compare places."
video:
  why:
    - show: "Two friends recommend restaurants"
      say: "You ask two friends for a restaurant. One gives you marks out of ten. The other gives you stars. How do you combine a seven with three stars? You don't. You ask each of them, just give me your list, best one first. And whatever's high on both lists, that's where you're going."
  how:
    - show: "Two kinds of search"
      say: "It's the same with search. One looks for the exact words. It's perfect for form twelve B. The other looks for meaning. It's perfect for, can I take time off for a wedding. And their scores mean completely different things."
      points: ["Keywords: exact names and codes", "Meaning: other words, same idea", "Scores can't be compared"]
    - show: "Only look at the places"
      say: "So we ignore the scores, and look at the places. First place gets the most points, second a little less, and so on. Add up the points from both lists. That's the whole trick. It has a long name, and it's one line of code."
      points: ["Points = 1 ÷ (60 + place)", "Add them up over the lists", "High on both lists wins"]
    - show: "Then ask an expert"
      say: "And afterwards, you can take the best thirty, and show them to a slower, more careful judge. It reads the question and the text together. You couldn't do that with a million documents. With thirty, it's fine."
  recap:
    - show: "Now build it"
      say: "It's one of those rare things that's simple, and works better than most of the clever alternatives. You'll have it in eight lines."
---
## Why

Vector search returns "Form 12C" when you ask for "Form 12B", because they look alike. Keyword search returns nothing for "time off for a wedding" when the policy says "marriage leave". Users ask both kinds of question.

```guess
q: "A document is 1st in the keyword list and missing from the vector list. Another is 3rd in both. Which one usually wins with rank fusion?"
options:
  - "The first, since it's number 1"
  - "The second, because it's in both lists"
  - "They tie"
answer: 1
why: "1/61 = 0.0164 for the first. 1/63 + 1/63 = 0.0317 for the second. Agreement between two different methods is strong evidence."
```

## What

**Reciprocal rank fusion (RRF)**

```
score(doc) = sum over the lists of 1 / (k + rank)        k is usually 60, rank starts at 1
```

`k` softens the advantage of the very first places, so one list can't dominate.

## How

```
question ─┬─► keyword search (BM25) ─► top 50 ─┐
          └─► vector search ─────────► top 50 ─┴─► RRF ─► rerank top 30 ─► best 5 to the model
```

- Apply **permission filters inside both searches**, not afterwards.
- A **reranker** reads question and passage together. It's slower and more accurate than comparing two separate vectors.
- Measure after every step: recall@50 after the search, recall@5 after reranking.

## Gotcha

More chunks in the prompt isn't safer. Irrelevant text distracts the model and costs money. Five good passages usually beat thirty mixed ones.
