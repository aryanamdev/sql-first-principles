---
title: "Build it: chunking"
module: 0
minutes: 13
keyidea:
  - "Chunks should be **complete thoughts**: cut at headings and paragraphs, not after a fixed number of characters."
  - "Give each chunk its **context** (document, section), or it loses its meaning once it's alone."
  - "Test chunk sizes with real questions. There is no universally best size."
code:
  - title: "chunks that stay whole"
    prompt: |
      Write `chunk(section, text, limit)`. Split the text into paragraphs (separated by a blank line). Join neighbouring paragraphs while the chunk stays within `limit` **words**. A single paragraph over the limit stays whole. Start every chunk with `"[section] "`, which doesn't count towards the limit.
    starter: |
      def chunk(section, text, limit):
          paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
          return paragraphs

      text = """Employees get 26 weeks of leave.

      Apply at least 8 weeks before.

      Contractors are not covered by this policy."""
      for c in chunk("Parental leave", text, 12):
          print(c)
          print("---")
    solution: |
      def chunk(section, text, limit):
          paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
          chunks, current, size = [], [], 0
          for p in paragraphs:
              n = len(p.split())
              if current and size + n > limit:
                  chunks.append(current)
                  current, size = [], 0
              current.append(p)
              size += n
          if current:
              chunks.append(current)
          return [f"[{section}] " + "\n\n".join(c) for c in chunks]

      text = """Employees get 26 weeks of leave.

      Apply at least 8 weeks before.

      Contractors are not covered by this policy."""
      for c in chunk("Parental leave", text, 12):
          print(c)
          print("---")
    tests: |
      r = chunk("Leave", "a b c\n\nd e f\n\ng h", 6)
      assert r == ["[Leave] a b c\n\nd e f", "[Leave] g h"], "With a limit of 6, the first two paragraphs (3 + 3 words) belong together and the third starts a new chunk."
      assert chunk("S", "one two three four", 2) == ["[S] one two three four"], "A paragraph longer than the limit should stay whole, on its own."
      assert chunk("S", "", 5) == [], "Empty text gives no chunks."
      assert all(c.startswith("[Leave] ") for c in r), "Every chunk should start with its section."
    hints:
      - "Keep a list `current` and its word count `size`."
      - "Before adding a paragraph: if `current` isn't empty and `size + n > limit`, save `current` and start a new one."
      - "Don't forget the last chunk after the loop."
reasoning:
  - kind: better
    prompt: "Your chunks are 1,500 tokens long. Answers are often vague, and the right chunk is found only 60% of the time. What do you try first?"
    choices:
      - text: "A better prompt."
        why: "The right text isn't reaching the model in 4 of 10 cases. No prompt can repair that."
      - text: "Smaller chunks split at headings, each with its section title, then measure on the same questions."
        correct: true
        why: "Big chunks mix topics, which blurs their embedding. Changing one thing and measuring shows whether it helped."
      - text: "A longer context window."
        why: "The problem is finding the right piece, not fitting it in."
    takeaway: "If you can't understand a chunk on its own, neither can the model."
video:
  why:
    - show: "A letter through the shredder"
      say: "Take a letter, and cut it into strips exactly five centimetres high. Some sentences are cut right through the middle. Now I hand you one strip, and it says, does not apply in the second year. What doesn't? You need the strip above. That's what bad chunking does."
  how:
    - show: "Cut where the text breathes"
      say: "So don't use a ruler. Look for where the writer stopped to breathe. A new heading, a new paragraph, the end of a list. People already divided it into thoughts for you. Use that."
      points: ["At headings", "At paragraphs", "Never in the middle of a table", "Join small ones until it's a good size"]
    - show: "Write where it came from"
      say: "And then put a label on every piece. This is from the leave policy, section parental leave. Because once it's out of the document, it doesn't know where it lived. That one little line often helps more than a better model does."
    - show: "How big?"
      say: "How big should they be? Big enough to answer something, small enough to be about one thing. Try a few sizes, ask your fifty real questions, and count how often the right piece comes back. Then you don't have to argue about it."
  recap:
    - show: "Read your own chunks"
      say: "And here's the best tip of all. Print out twenty of your chunks, and read them. If you can't understand one on its own, then neither can the model."
---
## Why

Search returns chunks, not documents. If a chunk mixes three topics, it's a weak match for all of them. If it's half a sentence, it's useless even when found.

```guess
q: "A policy says under the heading \"Contractors\": \"This benefit does not apply.\" The chunk contains only that sentence. What goes wrong?"
options:
  - "Nothing, the sentence is complete"
  - "It may be shown to an employee as if it applied to everyone"
  - "The search will never find it"
answer: 1
why: "Without its heading, the sentence has lost the most important word: contractors. Always carry the section title along with the text."
```

## What

| Method | Good | Bad |
|---|---|---|
| Fixed size | Simple | Cuts through sentences and tables |
| By structure | Whole thoughts | Uneven sizes |
| By structure, joined up to a limit | Whole thoughts, similar sizes | Needs a parser per format |

**Overlap:** repeat the last sentence or two in the next chunk, for text that keeps referring back.

## How

1. Split at headings, then at paragraphs.
2. Join neighbouring paragraphs until the limit is reached.
3. Add `document > section` at the top of each chunk.
4. Keep tables, code and lists in one piece.
5. Store where it came from, for citations and updates.
6. Measure: for 50 real questions, is the right chunk in the top 5?

## Gotcha

PDFs often lose their structure when text is extracted: columns get mixed and tables fall apart. Look at the extracted text before you tune anything else. Many "bad AI answers" are bad PDF extraction.
