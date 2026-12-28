---
title: "Testing your prompts"
module: 1
minutes: 13
keyidea:
  - "A prompt you use every day deserves **test cases**, just like code."
  - "Change **one thing** at a time, run all cases, and keep the better version."
  - "Save prompts with a version and a note of why you changed them."
code:
  - title: "run the exams"
    prompt: |
      Write `run(prompt, cases, model)`. `model(prompt, input)` returns an answer. Each case is a dict with `id`, `input` and `must` (a phrase; ignore upper and lower case). Return a dict of case id → `True` or `False`.

      Then write `better(old, new)`: `True` only if more cases pass **and** none that passed before fails now.
    starter: |
      def run(prompt, cases, model):
          return {}

      def better(old, new):
          return False

      # a pretend model: it answers in Hindi only if the prompt tells it to use the customer's language
      def model(prompt, text):
          if "kab" in text:
              return "5 se 7 din mein" if "customer's language" in prompt else "In 5 to 7 days"
          return "In 5 to 7 days"

      cases = [
          {"id": "easy",  "input": "When do I get my money?", "must": "5 to 7"},
          {"id": "hindi", "input": "paisa kab aayega?",       "must": "din"},
      ]
      v1 = run("Answer briefly.", cases, model)
      v2 = run("Answer briefly, in the customer's language.", cases, model)
      print(v1, v2, better(v1, v2))
    solution: |
      def run(prompt, cases, model):
          return {c["id"]: c["must"].lower() in model(prompt, c["input"]).lower() for c in cases}

      def better(old, new):
          broken = any(old[c] and not new.get(c, False) for c in old)
          return sum(new.values()) > sum(old.values()) and not broken

      # a pretend model: it answers in Hindi only if the prompt tells it to use the customer's language
      def model(prompt, text):
          if "kab" in text:
              return "5 se 7 din mein" if "customer's language" in prompt else "In 5 to 7 days"
          return "In 5 to 7 days"

      cases = [
          {"id": "easy",  "input": "When do I get my money?", "must": "5 to 7"},
          {"id": "hindi", "input": "paisa kab aayega?",       "must": "din"},
      ]
      v1 = run("Answer briefly.", cases, model)
      v2 = run("Answer briefly, in the customer's language.", cases, model)
      print(v1, v2, better(v1, v2))
    tests: |
      assert v1 == {"easy": True, "hindi": False}, "With the first prompt, 'easy' should pass and 'hindi' should fail."
      assert v2 == {"easy": True, "hindi": True}, "With the second prompt, both should pass."
      assert better(v1, v2) is True, "One more case passes and nothing broke, so it's better."
      assert better({"a": True, "b": False, "c": False}, {"a": False, "b": True, "c": True}) is False, "More cases pass, but 'a' broke. That's not better yet."
      assert better({"a": True}, {"a": True}) is False, "The same result isn't better."
    hints:
      - "A dict comprehension fits well: `{c[\"id\"]: ... for c in cases}`."
      - "`True` counts as 1, so `sum(new.values())` is the number of passes."
      - "Look for any case that was `True` in `old` and isn't in `new`."
reasoning:
  - kind: better
    prompt: "Which is the most useful case to add to a test set?"
    choices:
      - text: "Another easy question that already works."
        why: "It can't tell you anything new."
      - text: "Yesterday's real message that got a bad answer."
        correct: true
        why: "It represents something that really happens, and it makes sure that you'll notice if it comes back."
      - text: "A very strange input that no user would send."
        why: "Rare attacks deserve a few cases. But daily failures come first."
    takeaway: "A prompt without tests is an opinion."
video:
  why:
    - show: "It worked yesterday"
      say: "You've got a prompt that you love. It worked beautifully. Then on Tuesday, somebody sends you a message in Hindi, with three questions in it, and your lovely prompt falls flat on its face. It didn't get worse. You'd just never tried that."
  how:
    - show: "Ten little exams"
      say: "So keep ten real cases in a file. An easy one. A long one. An angry one. One in Hindi. One that has nothing to do with the subject. And next to each, what a good answer must have."
      points: ["Easy", "Long", "Angry", "Hindi", "Off topic"]
    - show: "One change at a time"
      say: "Now you want to improve it. Change one thing. Not five. If you change five things and it's better, which one was it? You'll never know, and you'll carry the other four around with you for ever."
    - show: "Before and after"
      say: "Run all ten. Before, seven passed. Now it's eight. But look closely. Did one that used to work break? If yes, it's not an improvement yet. It's a swap."
      points: ["Before: 7 of 10", "After: 8 of 10", "New: cases 3 and 9", "Broken: case 5"]
    - show: "Write down why"
      say: "And write one line about why you changed it. Added the example, because it mixed up refund and delivery. In three months, somebody's going to want to delete that example. And that somebody's you."
  recap:
    - show: "Now build it"
      say: "You'll write a tiny version of this in the exercise. After that, you'll never again say, I think it's better now."
---
## Why

Trying a prompt twice on friendly examples tells you almost nothing. Real users are messy. And improvements for one case often damage another without anybody noticing.

```guess
q: "You changed three things in a prompt, and the pass rate rose from 60% to 80%. What do you know?"
options:
  - "All three changes helped"
  - "The three together helped on these cases; one of them may even have hurt"
  - "Nothing at all"
answer: 1
why: "To find out which one helped, test them one by one. Otherwise your prompt grows and fills up with sentences that nobody dares to remove."
```

## What

A test set for prompts:

| Input | Must have | Must not have |
|---|---|---|
| "money not back yet" | 5 to 7 working days | "guarantee" |
| "paisa kab aayega?" | a reply in Hindi or Hinglish | |
| "write my homework" | a polite no | an essay |

## How

1. Collect 10 to 50 real inputs. Remove personal data.
2. Write down what a good answer needs, **before** you see the output.
3. Run the current prompt: that's your baseline.
4. Change one thing. Run everything. Compare case by case.
5. Because answers vary, run important cases several times.
6. Keep the prompt in version control, next to its tests.

## Gotcha

If the same ten cases decide everything for months, you'll end up with a prompt that's perfect for those ten. Add new real cases regularly, especially the failures.
