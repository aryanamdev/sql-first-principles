---
title: "Build it: talking to the Messages API"
module: 4
minutes: 13
keyidea:
  - "You send a list of **messages** and get the next one. The API **remembers nothing**: you send the history again."
  - "The `system` prompt holds lasting instructions. `max_tokens` limits the answer. Read `stop_reason`."
  - "Keep the API key on the server, in an environment variable. Never in a browser or an app."
code:
  - title: "a chat that remembers"
    prompt: |
      Write the class `Chat`. `client(system, messages)` returns a dict with `text` and `stop_reason`.

      - `ask(question)` adds the question to the history, calls the client with the **whole** history, adds the answer, and returns the text.
      - If `stop_reason` is `"max_tokens"`, return the text with `" [cut off]"` at the end. Keep the original text in the history.
      - If the client raises an error, remove the question from the history again and let the error through.
    starter: |
      class Chat:
          def __init__(self, client, system):
              self.client, self.system = client, system
              self.messages = []

          def ask(self, question):
              reply = self.client(self.system, [{"role": "user", "content": question}])
              return reply["text"]

      def fake_client(system, messages):
          n = sum(m["role"] == "user" for m in messages)
          return {"text": f"Answer {n} to: {messages[-1]['content']}", "stop_reason": "end_turn"}

      chat = Chat(fake_client, "Be brief.")
      print(chat.ask("Where should I go in summer?"))
      print(chat.ask("And in winter?"))
    solution: |
      class Chat:
          def __init__(self, client, system):
              self.client, self.system = client, system
              self.messages = []

          def ask(self, question):
              self.messages.append({"role": "user", "content": question})
              try:
                  reply = self.client(self.system, self.messages)
              except Exception:
                  self.messages.pop()
                  raise
              self.messages.append({"role": "assistant", "content": reply["text"]})
              return reply["text"] + (" [cut off]" if reply["stop_reason"] == "max_tokens" else "")

      def fake_client(system, messages):
          n = sum(m["role"] == "user" for m in messages)
          return {"text": f"Answer {n} to: {messages[-1]['content']}", "stop_reason": "end_turn"}

      chat = Chat(fake_client, "Be brief.")
      print(chat.ask("Where should I go in summer?"))
      print(chat.ask("And in winter?"))
    tests: |
      c = Chat(fake_client, "s")
      assert c.ask("a") == "Answer 1 to: a", "The first answer should come straight from the client."
      assert c.ask("b") == "Answer 2 to: b", "The second call must include the first question. Send the whole history."
      assert [m["role"] for m in c.messages] == ["user", "assistant", "user", "assistant"], "The history should alternate between user and assistant."
      c = Chat(lambda s, m: {"text": "half an ans", "stop_reason": "max_tokens"}, "s")
      assert c.ask("x") == "half an ans [cut off]", "Mark an answer that was cut off."
      assert c.messages[-1]["content"] == "half an ans", "Keep the original text in the history, without the mark."
      def broken(s, m): raise RuntimeError("overloaded")
      c = Chat(broken, "s")
      try:
          c.ask("x"); assert False, "The error should be passed on."
      except RuntimeError: pass
      assert c.messages == [], "After an error, remove the question from the history, so that the user can try again."
    hints:
      - "Add the question to `self.messages` **before** the call, and pass `self.messages`."
      - "Wrap the call in `try ... except Exception:`, remove the question with `pop()` and then `raise`."
      - "Save `reply[\"text\"]` in the history first, and add the mark only to what you return."
reasoning:
  - kind: bug
    prompt: "Users report that long answers stop in the middle of a sentence. Your code shows `r.content[0].text` and nothing else. What did you overlook?"
    choices:
      - text: "The model is broken."
        why: "It did what it was told."
      - text: "`stop_reason` is probably `max_tokens`. Check it, raise the limit, and don't assume that the first block is the text."
        correct: true
        why: "The API told you that the answer was cut off. Your code just didn't look."
      - text: "The internet connection."
        why: "A broken connection raises an error. It doesn't cut sentences neatly."
    takeaway: "Send the whole pile, read the stamp, and keep the key at home."
video:
  why:
    - show: "Passing notes"
      say: "Imagine that you're talking to somebody by passing notes under a door. And every time, they've forgotten everything. So each time, you push the whole pile through. My first note, your answer, my second note. And they read the pile, and add one more. That's the entire API."
  how:
    - show: "The pile"
      say: "So a request's just a pile. Each note says who wrote it. User, or assistant. And there's one note at the top, with the house rules. That one's called system."
      points: ["system: the house rules", "user: a question", "assistant: the last answer", "user: the next question"]
    - show: "What comes back?"
      say: "And you get back one new note. But look at the corner, there's a little stamp that says why it stopped. End turn means, I'm finished. Max tokens means, I ran out of paper. If you don't look at the stamp, you'll show someone half an answer."
      points: ["end_turn: finished", "max_tokens: cut off", "tool_use: it wants something done"]
    - show: "Keep the key at home"
      say: "And there's a key that you need, so that it knows who's paying. Anyone who has the key can spend your money. So it stays on your server. Your website talks to your server, and your server talks to the API. Never put it in the page, however briefly."
    - show: "That's really all"
      say: "Everything else that you'll hear about, agents, tools, memory, is built on this pile of notes. If you've understood the pile, the rest is just decoration."
  recap:
    - show: "Now build it"
      say: "You'll write a small chat class, with a pretend client. Then you'll have seen it from the inside. And with a real key, the same code would talk to a real model."
---
## Why

The chat app is one product built on the API. With the API you can put a model into your own product: a form that fills itself in, a search that understands, a nightly report.

```guess
q: "A user asks \"and in winter?\" as their second question. Your code sends only this message. What happens?"
options:
  - "The API finds the earlier message by itself"
  - "The model doesn't know what \"in winter\" refers to"
  - "It returns an error"
answer: 1
why: "Each request stands alone. Without the first question and answer, the second makes no sense. Always send the conversation so far."
```

## What

```python
import anthropic
client = anthropic.Anthropic()          # reads ANTHROPIC_API_KEY from the environment

r = client.messages.create(
    model="claude-sonnet-5-6",
    max_tokens=1000,
    system="You help tourists in Pune. Answer in at most 3 sentences.",
    messages=[
        {"role": "user", "content": "Where should I go in summer?"},
        {"role": "assistant", "content": "Go up to Sinhagad early in the morning..."},
        {"role": "user", "content": "And in winter?"},
    ],
)
text = next(b.text for b in r.content if b.type == "text")
print(text, r.stop_reason, r.usage.input_tokens, r.usage.output_tokens)
```

`content` is a **list of blocks** (text, thinking, tool use), so look for the text block instead of assuming that it's the first.

| `stop_reason` | Do |
|---|---|
| `end_turn` | Show the answer |
| `max_tokens` | It was cut off: raise the limit, or let it continue |
| `tool_use` | Run the tool, send the result |
| `refusal` | It declined: tell the user, and don't blindly repeat |

## How

- **Streaming** shows the text while it's being written. Use it for anything that people wait for.
- Thinking counts towards the output, so set `max_tokens` generously.
- Store `usage` for every call. That's your bill.
- Catch errors: 429 (too many requests) and overload, wait and retry.
- Older tutorials begin the model's answer for it ("prefill"). Current models reject that. Use structured outputs instead.

## Gotcha

An API key in a web page or an app is public, however well you hide it. If one has been exposed, revoke it at once. Deleting it from the code isn't enough.
