---
title: "Build it: the context window as a budget"
module: 2
minutes: 13
keyidea:
  - "The model remembers nothing between calls. **Your app sends the conversation again each time.**"
  - "The window holds instructions, history, documents, tool results and the answer. Plan who gets how much."
  - "When it gets full: drop old turns, **summarise**, or store facts outside and fetch them when needed."
code:
  - title: "fit the conversation into the budget"
    prompt: |
      Write `fit(system, history, budget)`. Always keep the system message. Then keep as many of the **newest** messages as fit, in their original order. Stop at the first message that doesn't fit. Count tokens with the given `count` function.
    starter: |
      def count(text):
          return len(text.split())      # a stand-in for a real token counter

      def fit(system, history, budget):
          return [system] + history

      system = "Be brief"
      history = ["hello there", "hi how can I help", "where is order 42", "it ships today"]
      print(fit(system, history, 10))
    solution: |
      def count(text):
          return len(text.split())      # a stand-in for a real token counter

      def fit(system, history, budget):
          left = budget - count(system)
          kept = []
          for message in reversed(history):
              if count(message) > left:
                  break
              kept.append(message)
              left -= count(message)
          return [system] + kept[::-1]

      system = "Be brief"
      history = ["hello there", "hi how can I help", "where is order 42", "it ships today"]
      print(fit(system, history, 10))
    tests: |
      assert fit("Be brief", ["hello there", "hi how can I help", "where is order 42", "it ships today"], 10) == ["Be brief", "where is order 42", "it ships today"], "With a budget of 10, the two newest messages fit after the system message (2 + 3 + 4 = 9)."
      assert fit("Be brief", ["one two three"], 2) == ["Be brief"], "If nothing fits, keep only the system message."
      assert fit("a", ["b", "c c c c c", "d"], 3) == ["a", "d"], "Stop at the first message that doesn't fit, so there's no hole in the middle of the conversation."
      assert fit("a", ["b", "c"], 100) == ["a", "b", "c"], "If everything fits, keep everything in order."
    hints:
      - "Go through the history backwards: `reversed(history)`."
      - "Subtract each kept message from the budget, and `break` when one is too big."
      - "You collected them newest first, so reverse the list at the end: `kept[::-1]`."
reasoning:
  - kind: bug
    prompt: "A travel bot asks for the destination again after 40 messages, although the user gave it at the start. What is the best fix?"
    choices:
      - text: "Tell the model \"remember the destination\"."
        why: "It can't remember what's no longer in the window."
      - text: "Keep confirmed facts (destination, dates, budget) in a small note that is sent every time, and trim only the chat."
        correct: true
        why: "Facts survive while old small talk goes. It's cheaper than sending everything, too."
      - text: "Use a model with a bigger window."
        why: "It postpones the problem and makes every call more expensive."
    takeaway: "The model knows what's in the window. You decide what's in the window."
video:
  why:
    - show: "The friend with no memory"
      say: "Imagine a brilliant friend who forgets everything the moment you hang up. So each time you ring, you have to begin with, hello, it's me, we were talking about the wedding, you said this, I said that. That's a chat with a language model. Every single message."
    - show: "It only looks like memory"
      say: "It feels as if it remembers. It doesn't. The app is quietly sending the entire conversation again, every time you press enter. And that's why long chats get slower, and cost more."
  how:
    - show: "Who gets a seat?"
      say: "So think of it as seats on a bus. The instructions need seats. The documents, the history, the answer. And you have to keep some free for the answer, or it'll stop in the middle of a sentence."
      points: ["Instructions", "Documents and tool results", "The conversation", "Seats kept free for the answer"]
    - show: "The bus is full"
      say: "Now what if it's full? Easiest, the oldest messages get off. That's fine for small talk. It's not fine if the oldest message was, I'm allergic to peanuts."
    - show: "Write it down somewhere"
      say: "So keep the important things somewhere else. Facts go into a note that's always there. Old conversation becomes a short summary. And documents stay in the cupboard until somebody needs them."
      points: ["Keep facts in a note", "Summarise old turns", "Fetch documents when needed"]
  recap:
    - show: "Bigger isn't free"
      say: "Windows are enormous now. But a full one is slower, it costs more, and important things get lost in it. The skill isn't filling it. It's choosing."
    - show: "Now build it"
      say: "In the exercise you'll do the first version. Keep the instructions, keep the newest messages that fit, and leave the rest behind."
---
## Why

Every call starts from nothing. If your app doesn't send something, the model doesn't know it. If your app sends everything, calls get slow and expensive and the useful parts drown.

```guess
q: "A user has sent 20 messages in a chat. What does the app send to the model for the 21st?"
options:
  - "Only message 21"
  - "Instructions, the earlier messages (or a summary), and message 21"
  - "A link to the conversation"
answer: 1
why: "The model has no memory of its own between calls. The history is sent again each time, and paid for each time, though caching can make repeated parts much cheaper."
```

## What

**Context engineering** is deciding what the model sees at each step.

| Part | Typical strategy |
|---|---|
| Instructions | Short, stable, first |
| Facts about the user | A small note, always included |
| History | Recent turns in full, older ones summarised |
| Documents | Fetched for the question, not all of them |
| Tool results | Trimmed to the fields that matter |
| Answer | Space reserved |

## How

1. Count tokens for each part.
2. Set a budget that's well below the limit.
3. Put stable parts first, so they can be cached.
4. With long documents, put the text first and the question last.
5. In long tasks, let the model write progress to a file and start again with a clean window.

**Context rot:** accuracy tends to fall as the window fills, even below the limit. A short, relevant context usually beats a long, complete one.

## Gotcha

Summaries lose details without telling you. Keep numbers, names, decisions and promises word for word in a separate list, and summarise only the talk around them.
