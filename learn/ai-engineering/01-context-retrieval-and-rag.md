---
title: "Context: retrieval and RAG"
module: 0
minutes: 11
keyidea:
  - "A model knows nothing about your documents. **RAG** finds the relevant pieces and puts them in the prompt."
  - "Quality depends mostly on **retrieval**: how you split documents, search (meaning and keywords) and rank."
  - "Ask for answers **only from the sources, with citations**, and let the model say that it didn't find it."
reasoning:
  - kind: bug
    prompt: "An internal bot answers \"How many days of paternity leave do we get?\" wrongly. The policy document contains the right number. What do you check first?"
    choices:
      - text: "Whether a bigger model gets it right."
        why: "If the right text never reached the model, a bigger one will only guess more elegantly."
      - text: "Which chunks were retrieved for this question, and whether the right one was among them."
        correct: true
        why: "If it's missing, fix chunking or search. If it's there, look at the prompt and the model. You need to know which half failed."
      - text: "The temperature."
        why: "It has little effect when the right fact is, or isn't, in front of the model."
    takeaway: "When a RAG answer is wrong, read what the model was given before you blame the model."
video:
  why:
    - show: "The open book exam"
      say: "There are two kinds of exam. In one, you have to remember everything, and when you don't, you make something up and hope. In the other, the book's on the table. You find the page, you read it, and you answer. Which student would you trust with your leave policy?"
    - show: "Give it the book"
      say: "A model on its own is the first student. It's never seen your company's handbook. So, give it the book. Well, not the whole book. The right page. That's all RAG is. An ugly word for an open book exam."
  how:
    - show: "Cut the book into pages"
      say: "First, you have to cut the book into pieces. If they're too big, the answer's buried in other things. Too small, and you get a sentence like, this doesn't apply in the second year. What doesn't? So cut where the text itself takes a breath. At headings. At paragraphs."
      points: ["Too big: the answer is buried", "Too small: the meaning is gone", "Cut at headings and paragraphs", "Keep the title with each piece"]
    - show: "Find the right pages"
      say: "Then, somebody asks a question. We put it on that map of meaning, and look for the closest pieces. And at the same time, we do a plain old word search. Because meaning is good for, can I take time off for a wedding. And words are good for, form twelve B."
      points: ["By meaning: \"time off for a wedding\"", "By words: \"form 12B\"", "Join both lists", "Then pick the best five"]
    - show: "Now, answer from this"
      say: "Then we write the note. Here's the question. Here are five pages. Answer using only these, and tell me which page you used. And if it isn't in there, say so. That last sentence is worth more than any clever trick."
      code: |
        Answer only from the sources below.
        Cite them like [2].
        If the answer isn't there, say you couldn't find it.
    - show: "Whose pages may she see?"
      say: "And be careful. The salaries are in those documents too. The search has to know who's asking, and only look at pages that she's allowed to open. Do that before the search, not by asking the model to be discreet."
    - show: "When it's wrong, look here first"
      say: "And when it gives a wrong answer, don't touch the prompt yet. Look at the pages it was given. Was the right one there? Very often, it wasn't. The student was fine. We'd handed her the wrong page."
  recap:
    - show: "Begin with fifty questions"
      say: "So before you build anything, write down fifty real questions, and for each one, the page with the answer. Now you can measure. Did we find that page, yes or no?"
    - show: "Sometimes you don't need any of it"
      say: "And if your whole handbook's only ten pages long? Then just give it all ten pages. You don't need a search engine to find something on your own desk."
---
## Why

A general model doesn't know your policies, your products or yesterday's changes. Retrieval gives it the right text at the right moment, and gives the reader something to check.

```guess
q: "A company bot gives a wrong answer, although the right text is in a document. Where's the mistake most often?"
options:
  - "In the model's intelligence"
  - "In the search: the right passage never reached the model"
  - "In the font of the document"
answer: 1
why: "The model can only use what it's given. That's why you check the retrieved passages first."
```

## What

**RAG** (retrieval-augmented generation):

```
prepare:  documents → chunks → embeddings → index
ask:      question → search → rerank → prompt with sources → answer with citations
```

- **Chunk:** a piece of a document, often 200 to 800 tokens.
- **Vector search:** finds chunks with a similar meaning. An index such as **HNSW** makes it fast by being approximately right.
- **Hybrid search:** combines meaning with keywords (BM25).
- **Reranker:** a slower, more precise model that reorders the top 20 to 50 results.

## How

1. **Chunk along the structure.** Keep headings, tables and lists together. Add the document title and section to each chunk. A little overlap helps when sentences refer back.
2. **Store metadata:** source, date, version, who may see it.
3. **Filter first** by permission and date, then search.
4. **Combine** both result lists, for example with reciprocal rank fusion, rerank, and keep the best 3 to 8.
5. **Prompt:** number the sources, require citations, allow "not found".

In Postgres with the `pgvector` extension:

```sql
SELECT id, title, body
FROM chunks
WHERE team_id = $2                       -- permission first
ORDER BY embedding <=> $1                -- cosine distance to the question
LIMIT 20;
```

**Measure the two halves separately**

| Half | Question | Metric |
|---|---|---|
| Retrieval | Is the right chunk in the top k? | Recall@k |
| Answer | Does it follow the sources? | Faithfulness, correct citations |

## Gotcha

Old versions are the silent killer. If both the 2024 and the 2026 leave policy are in the index, the search may prefer the old one because its wording is closer. Remove outdated documents, or filter by "current".
