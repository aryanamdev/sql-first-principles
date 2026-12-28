---
title: "Build it: a tokenizer"
module: 0
minutes: 14
keyidea:
  - "A tokenizer learns which pairs of pieces appear together most often and **merges** them, again and again."
  - "Common words become one token. Rare words, names and many Indian-language words become several."
  - "The same text can cost a different number of tokens on different models, so measure instead of guessing."
code:
  - title: "merge the most common pair"
    prompt: |
      Write `most_common_pair(words)` and `merge(words, pair)`. Each word is a list of pieces, for example `["l", "o", "w"]`.

      - `most_common_pair` returns the pair of neighbours that appears most often, as a tuple. If two are equally common, return the one you met first.
      - `merge` returns the words with that pair glued together wherever it appears.
    starter: |
      def most_common_pair(words):
          counts = {}
          # count every neighbouring pair in every word
          return None

      def merge(words, pair):
          # glue the pair together wherever it appears
          return words

      words = [list(w) for w in "low low low lower lowest".split()]
      for step in range(3):
          pair = most_common_pair(words)
          print(step + 1, pair)
          if pair is None: break
          words = merge(words, pair)
      print(words)
    solution: |
      def most_common_pair(words):
          counts = {}
          for w in words:
              for a, b in zip(w, w[1:]):
                  counts[(a, b)] = counts.get((a, b), 0) + 1
          return max(counts, key=counts.get) if counts else None

      def merge(words, pair):
          out = []
          for w in words:
              new, i = [], 0
              while i < len(w):
                  if i + 1 < len(w) and (w[i], w[i + 1]) == pair:
                      new.append(w[i] + w[i + 1])
                      i += 2
                  else:
                      new.append(w[i])
                      i += 1
              out.append(new)
          return out

      words = [list(w) for w in "low low low lower lowest".split()]
      for step in range(3):
          pair = most_common_pair(words)
          print(step + 1, pair)
          if pair is None: break
          words = merge(words, pair)
      print(words)
    tests: |
      assert most_common_pair([["a","b"],["a","b"],["b","c"]]) == ("a","b"), "In [a b], [a b], [b c] the most common pair is ('a', 'b')."
      assert merge([["l","o","w"]], ("l","o")) == [["lo","w"]], "Merging ('l','o') in [l o w] should give [lo w]."
      assert merge([["a","a","a"]], ("a","a")) == [["aa","a"]], "In [a a a] the first two merge and the third stays: [aa a]."
      assert words[0] == ["low"], "After the merges, 'low' should be a single piece."
    hints:
      - "`zip(w, w[1:])` gives every pair of neighbours in a word."
      - "`max(counts, key=counts.get)` returns the key with the highest count, and the first one if there's a tie."
      - "In `merge`, walk with an index. When the pair matches, add the glued piece and move on by 2. Otherwise add one piece and move on by 1."
reasoning:
  - kind: concept
    prompt: "A chat app's token use rises 60% after launching in Tamil, with the same number of messages of the same length. What is the likeliest reason?"
    choices:
      - text: "Tamil users write more."
        why: "The messages have the same length. The difference is in how they are cut up."
      - text: "The tokenizer saw less Tamil in training, so it cuts Tamil into smaller pieces."
        correct: true
        why: "More pieces for the same meaning. Measure it per language before you set prices or limits."
      - text: "The model thinks harder in Tamil."
        why: "Input tokens are counted before the model does anything."
    takeaway: "Tokens measure how familiar the text was to the tokenizer, not how much it says."
video:
  why:
    - show: "Making shorthand"
      say: "You're taking notes in a very fast lecture. After a while, you stop writing the word government. You write a little G with a line over it. Nobody taught you that. You noticed it kept coming up, so you made it shorter. A tokenizer does exactly the same thing."
  how:
    - show: "Start with letters"
      say: "At the beginning, it only knows single letters. Then it reads a mountain of text, and asks one question. Which two pieces sit next to each other most often? Let's say it's T and H. So it glues them together. Now T H is one piece."
      points: ["Start: t, h, e, r, e", "Most common pair: t + h", "Merge: th, e, r, e", "Again: th + e"]
    - show: "And again, thousands of times"
      say: "And then it asks again. And again. After thousands of rounds, the common words are whole, and rare words are still in bits. That's the entire method. You're about to write the important step yourself."
    - show: "Why your language may cost more"
      say: "Now think about which text it was reading. If most of it was English, then English gets the nice short pieces. Hindi and Tamil get chopped more finely. Same meaning, more pieces, a bigger bill. That's not a law of nature. It's just what it practised on."
  recap:
    - show: "Count, don't guess"
      say: "So never guess the size of a prompt from the number of words. Every provider gives you a way to count. Use it."
    - show: "Now build it"
      say: "Go down to the exercise. It's about ten lines. And once you've done it, tokens will never feel mysterious again."
---
## Why

A model needs a fixed list of pieces to work with. Whole words would need an endless list, because new words and names keep appearing. Single letters would make every text very long. The answer lies in between, and it can be learned from data.

```guess
q: "You train a tokenizer on \"low low low lower lowest\". Which pair of letters does it merge first?"
options:
  - "e + r"
  - "l + o (or o + w: they are equally common)"
  - "w + e"
answer: 1
why: "Both `l o` and `o w` appear 5 times, once in every word. `w e` appears only twice. Common pairs win, so frequent words turn into single tokens quickly."
```

## What

**Byte pair encoding (BPE)**:

1. Split the text into characters.
2. Count every neighbouring pair.
3. Merge the most common pair into one new piece.
4. Repeat until the vocabulary is as large as you want.

| Round | Merge | `lower` becomes |
|---|---|---|
| 0 | | `l o w e r` |
| 1 | `l`+`o` | `lo w e r` |
| 2 | `lo`+`w` | `low e r` |

## How

Things that follow from this:

- **Spaces count.** "received" at the start of a line and " received" in a sentence are often different tokens.
- **Numbers split oddly.** `123456` may become `123` and `456`, one reason why models slip in long arithmetic.
- **Languages differ.** Text that was rare in training gets smaller pieces, so the same sentence costs more.
- **Models differ.** Anthropic's documentation puts 1 million tokens at roughly 555,000 English words on its current tokenizer, and about 750,000 on the older one.

## Gotcha

Don't use one provider's tokenizer to estimate another's bill. The counts can differ by a third or more. Use the token-counting tool of the model you will call.
