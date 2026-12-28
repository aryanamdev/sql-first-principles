---
title: "Build it: prompt caching"
module: 4
minutes: 12
keyidea:
  - "Caching reuses the **identical beginning** of a prompt. Reading it costs a tenth of the input price or less."
  - "Put stable parts first (tools, system, documents) and changing parts last. **One changed character** early on breaks it."
  - "Check `cache_read_input_tokens`. If it's always 0, something at the beginning keeps changing."
code:
  - title: "how much can be reused?"
    prompt: |
      Prompts are lists of blocks (`(name, tokens)`). Write `reusable(old, new)`: the number of tokens at the **beginning** that are identical in both. Then write `input_cost(old, new, price)`: reused tokens cost 0.1 × price, all the others 1.25 × price (they're written to the cache). `price` is per single token here.
    starter: |
      def reusable(old, new):
          return 0

      def input_cost(old, new, price):
          return 0

      rules, doc = ("rules", 1000), ("handbook", 9000)
      clock_first = [("time 09:14", 10), rules, doc, ("question 1", 20)], [("time 09:15", 10), rules, doc, ("question 2", 20)]
      clock_last  = [rules, doc, ("time 09:14", 10), ("question 1", 20)], [rules, doc, ("time 09:15", 10), ("question 2", 20)]
      print("clock first:", reusable(*clock_first), input_cost(*clock_first, 1))
      print("clock last: ", reusable(*clock_last), input_cost(*clock_last, 1))
    solution: |
      def reusable(old, new):
          total = 0
          for a, b in zip(old, new):
              if a != b:
                  break
              total += b[1]
          return total

      def input_cost(old, new, price):
          hit = reusable(old, new)
          fresh = sum(tokens for _, tokens in new) - hit
          return (hit * 0.1 + fresh * 1.25) * price

      rules, doc = ("rules", 1000), ("handbook", 9000)
      clock_first = [("time 09:14", 10), rules, doc, ("question 1", 20)], [("time 09:15", 10), rules, doc, ("question 2", 20)]
      clock_last  = [rules, doc, ("time 09:14", 10), ("question 1", 20)], [rules, doc, ("time 09:15", 10), ("question 2", 20)]
      print("clock first:", reusable(*clock_first), input_cost(*clock_first, 1))
      print("clock last: ", reusable(*clock_last), input_cost(*clock_last, 1))
    tests: |
      assert reusable(*clock_first) == 0, "The clock comes first and changed, so nothing after it can be reused."
      assert reusable(*clock_last) == 10000, "Rules and handbook are identical at the beginning: 1,000 + 9,000 tokens."
      assert abs(input_cost(*clock_last, 1) - (1000 + 30 * 1.25)) < 1e-6, "10,000 tokens at 0.1 plus 30 at 1.25."
      assert abs(input_cost(*clock_first, 1) - 10030 * 1.25) < 1e-6, "With nothing reusable, all 10,030 tokens cost 1.25."
      assert reusable([], [("a", 5)]) == 0, "The first call has nothing to reuse."
    hints:
      - "Go through both lists together with `zip(old, new)`, and stop at the first difference."
      - "It must be a `break`. Equal blocks after a difference don't count."
      - "Fresh tokens = all tokens of the new prompt minus the reused ones."
reasoning:
  - kind: bug
    prompt: "A team turned caching on, and the bill went **up** by 20%. `cache_read_input_tokens` is always 0. Why?"
    choices:
      - text: "Caching costs more in general."
        why: "Only if you write to the cache and never read from it."
      - text: "Something at the beginning changes in every call, so they pay for writing each time (1.25×) and never read."
        correct: true
        why: "Compare two complete requests character by character. Common causes are a time, a random id or tools in a changing order."
      - text: "The model is too large."
        why: "The size of the model makes no difference to this pattern."
    takeaway: "Stable things first, changing things last, and watch the meter."
video:
  why:
    - show: "The bookmark"
      say: "You're reading a thick book, a bit each evening. Do you begin on page one, every night? Of course not. You've got a bookmark. But if somebody rewrites page three while you're asleep, your bookmark's no good. You'd have to read it all again from there. That's caching."
  how:
    - show: "The same beginning"
      say: "Your help bot sends the same rules and the same twenty pages with every question. Reading them costs money, every time. With a cache, the provider keeps the place. First time, you pay a little extra. After that, it's a small fraction."
      points: ["First time: about 25% extra", "Then: a tenth, or even less", "For about 5 minutes, renewed on use"]
    - show: "It has to be exactly the same"
      say: "But it has to be exactly the same, from the very first letter. And that's where people trip. They write at the top, today is Monday, nine fourteen and three seconds. A second later it's different, and the whole bookmark's gone."
    - show: "Order is everything"
      say: "So the order's everything. First whatever never changes. Then what seldom changes. And right at the end, the new question. It's like packing a suitcase. The things you'll need first go on top."
      points: ["1. Tools", "2. System prompt", "3. Documents", "4. Conversation", "5. The new question"]
    - show: "Look at the meter"
      say: "And look at the numbers that come back. It tells you how much was read from the cache. If that says zero, every single time, then something at the top's wobbling. Go and find it."
  recap:
    - show: "Now build it"
      say: "You'll write a tiny cache checker. How much of the beginning's the same? Then you'll see straight away why that harmless little clock was so expensive."
---
## Why

In a chat, an agent or a document assistant, most of the prompt is the same in every call. Processing it again each time costs money and makes users wait.

```guess
q: "Which of these lines breaks the cache if it stands at the top of the system prompt?"
options:
  - "\"You are a helpful assistant for Tixly.\""
  - "\"Current time: 09:14:03\""
  - "\"Answer in at most 3 sentences.\""
answer: 1
why: "The time changes with every call, and everything after it has to be processed again. Put it at the end, next to the user's question."
```

## What

With the Claude API, the simplest form is a single field on the request:

```python
r = client.messages.create(
    model="claude-sonnet-5-6", max_tokens=1000,
    cache_control={"type": "ephemeral"},          # 5 minutes; {"ttl": "1h"} for longer
    system=LONG_RULES,
    messages=history,
)
print(r.usage.cache_read_input_tokens, r.usage.cache_creation_input_tokens)
```

You can also mark the end of a stable part yourself, with `cache_control` on that block.

| Input tokens | Price compared with normal |
|---|---|
| Written to the cache (5 minutes) | 1.25× |
| Written to the cache (1 hour) | 2× |
| Read from the cache | 0.1×, on some models less |

(December 2026.) There's a minimum length, 512 tokens on most current models. Anything shorter isn't cached.

## How

The order counts: `tools` → `system` → `messages`. A change in the tools invalidates everything after them.

- Keep tool definitions in a fixed order.
- No times, random ids or user names at the beginning.
- Only **add** to a conversation. Don't rewrite earlier messages.
- It already pays off with the **second** use: 1.25 + 0.1 = 1.35, instead of 2.

## Gotcha

A cache speeds up reading. It doesn't store answers: the same question can still get a different reply. If you want to reuse answers, store them yourself.
