---
title: "Build it: graders"
module: 2
minutes: 13
keyidea:
  - "A **grader** turns \"looks good\" into pass or fail. Start with code: exact, contains, valid JSON, within a range."
  - "Test cases need **must have** and **must not have**. Include the nasty ones."
  - "Run every case after every change, and look at **which** cases changed, not only at the total."
code:
  - title: "a small test bench"
    prompt: |
      Write `grade(answer, case)`, which returns `True` if every `must` phrase is in the answer and no `must_not` phrase is. Ignore upper and lower case; both keys can be missing. Then write `compare(old, new)`: given two dicts of case id → passed, return `(fixed, broken)` as sorted lists.
    starter: |
      def grade(answer, case):
          return True

      def compare(old, new):
          return [], []

      case = {"must": ["5 to 7 working days"], "must_not": ["guarantee", "tomorrow"]}
      print(grade("You'll have it in 5 to 7 Working Days.", case))
      print(grade("Tomorrow, I guarantee it!", case))
      print(compare({"a": True, "b": False, "c": True}, {"a": True, "b": True, "c": False}))
    solution: |
      def grade(answer, case):
          text = answer.lower()
          return (all(p.lower() in text for p in case.get("must", []))
                  and not any(p.lower() in text for p in case.get("must_not", [])))

      def compare(old, new):
          fixed = sorted(c for c in new if new[c] and not old.get(c, False))
          broken = sorted(c for c in new if not new[c] and old.get(c, False))
          return fixed, broken

      case = {"must": ["5 to 7 working days"], "must_not": ["guarantee", "tomorrow"]}
      print(grade("You'll have it in 5 to 7 Working Days.", case))
      print(grade("Tomorrow, I guarantee it!", case))
      print(compare({"a": True, "b": False, "c": True}, {"a": True, "b": True, "c": False}))
    tests: |
      c = {"must": ["5 to 7 working days"], "must_not": ["guarantee"]}
      assert grade("In 5 to 7 Working Days.", c) is True, "Ignore upper and lower case."
      assert grade("In 5 to 7 working days, guaranteed.", c) is False, "'guarantee' is forbidden, also inside 'guaranteed'."
      assert grade("Soon.", c) is False, "The required phrase is missing."
      assert grade("Anything", {}) is True, "A case without must or must_not should pass."
      assert compare({"a": True, "b": False, "c": True}, {"a": True, "b": True, "c": False}) == (["b"], ["c"]), "b was fixed, c was broken."
    hints:
      - "Make both texts lower case before comparing."
      - "`all(...)` for what must be there, `not any(...)` for what mustn't."
      - "Fixed: passes now and didn't before. Broken: the other way round."
reasoning:
  - kind: ai
    prompt: "An assistant \"improved\" your prompt and reports 100% on your 12 test cases, up from 75%. The new prompt contains the 12 answers as examples. What do you think?"
    choices:
      - text: "Excellent, ship it."
        why: "It has seen the exam questions together with the answers."
      - text: "It proves nothing. Test cases must not appear in the prompt. Test it on cases it has never seen."
        correct: true
        why: "That's like training on the test set. Keep examples and test cases strictly apart."
      - text: "Add 12 more examples."
        why: "They'd only be more memorised answers."
    takeaway: "If the answers are in the prompt, you're testing its memory, not its skill."
video:
  why:
    - show: "The driving test"
      say: "Imagine a driving test, where the examiner says at the end, yes, that felt all right. You'd want to know what he was looking at, wouldn't you? Did you stop at the red light? Did you check the mirror? Yes or no. That's how we'll test an AI, too."
  how:
    - show: "What must be in it?"
      say: "Take one question. When do I get my money back? What does a good answer have to contain? Five to seven days. And what mustn't it contain? The word guarantee. Two checks. A computer can do both in a millisecond."
      points: ["Must have: 5 to 7 working days", "Must not have: guarantee", "Must not have: tomorrow"]
    - show: "Put in the nasty ones"
      say: "Now collect fifty of them. And don't only take the nice ones. Take the one with four spelling mistakes. The one where somebody asks two things. The one that tries to get a free refund. That's where you'll learn something."
    - show: "Look at what moved"
      say: "Then change your prompt, and run it again. Forty two out of fifty. Before, it was forty. Better! But look closer. Six got better, and four got worse. Which four? Perhaps those are the ones with money in them. The total didn't tell you that."
      points: ["Before: 40 of 50", "After: 42 of 50", "Fixed: 6, broken: 4", "Look at the 4"]
  recap:
    - show: "Now build it"
      say: "You'll write the little machine that does this. Once you've got it, you can change anything without fear. That's worth more than any clever prompt."
---
## Why

Every change to a prompt, a model or a tool can fix one thing and break another. If you can't see which, you're guessing.

```guess
q: "Your prompt change raises the pass rate from 80% to 84% on 50 cases. Is that proof that it's better?"
options:
  - "Yes, 4 points is a lot"
  - "Not by itself: that's 2 cases, so look at which ones changed"
  - "No, tests never prove anything"
answer: 1
why: "Two cases of 50 can be chance, especially if the model's answers vary. See which cases flipped, run it more than once, and add cases."
```

## What

| Grader | For | Example |
|---|---|---|
| Exact match | Labels | `answer == "refund"` |
| Contains, or doesn't | Facts, forbidden promises | "5 to 7 working days" |
| Structure | Data | Valid JSON with these fields |
| Range | Numbers | Total within ₹1 |
| Runs | Code | The tests pass |
| Model as judge | Tone, clarity | "Is it polite? yes/no" |
| Person | The final word | Weekly sample |

## How

1. 20 to 50 real cases, with tags such as `refund`, `typos`, `attack`.
2. The cheapest grader that decides the question.
3. Report totals **per tag**. 90% overall can hide 40% on refunds.
4. Compare case by case with the previous run.
5. Every real failure becomes a new case.

## Gotcha

Checks that are too strict punish good answers. "5-7 working days" and "five to seven working days" are both right. Look at the failures before you blame the model. Often it's the grader that's wrong.
