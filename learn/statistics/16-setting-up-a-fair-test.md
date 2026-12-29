---
title: "Setting up a fair test"
module: 4
minutes: 11
keyidea:
  - "Write down the **hypothesis, main metric, guardrails, size and end date** before you start."
  - "Assign by **person**, at random, and always the same way: hash the user's id."
  - "Check the **split** before you look at the result. If it's off, the test is broken."
code:
  - title: "fair assignment and head count"
    prompt: |
      Write

      - `group(user_id, test)`: `"A"` or `"B"`, half and half, always the same for the same user and test, and mixed again for every test. Use `hashlib.sha256` on the text `f"{test}:{user_id}"`.
      - `split_ok(a, b)`: `True` if the number in A is at most 3 × `√(n / 4)` away from half of `n = a + b`.
    starter: |
      import hashlib

      def group(user_id, test):
          return "A" if user_id % 2 else "B"

      def split_ok(a, b):
          return True

      counts = {"A": 0, "B": 0}
      for u in range(10_000): counts[group(u, "short-form")] += 1
      print(counts, split_ok(**{k.lower(): v for k, v in counts.items()}))
      print("52,000 against 48,000:", split_ok(52_000, 48_000))
    solution: |
      import hashlib

      def group(user_id, test):
          h = hashlib.sha256(f"{test}:{user_id}".encode()).hexdigest()
          return "A" if int(h, 16) % 2 == 0 else "B"

      def split_ok(a, b):
          n = a + b
          return abs(a - n / 2) <= 3 * (n / 4) ** 0.5

      counts = {"A": 0, "B": 0}
      for u in range(10_000): counts[group(u, "short-form")] += 1
      print(counts, split_ok(**{k.lower(): v for k, v in counts.items()}))
      print("52,000 against 48,000:", split_ok(52_000, 48_000))
    tests: |
      one = [group(u, "one") for u in range(20_000)]
      assert set(one) == {"A", "B"}, "group should return 'A' or 'B'."
      assert abs(one.count("A") - 10_000) < 300, "About half of the users should be in A."
      assert one == [group(u, "one") for u in range(20_000)], "The same user in the same test must always get the same group."
      two = [group(u, "two") for u in range(20_000)]
      same = sum(x == y for x, y in zip(one, two)) / 20_000
      assert 0.45 < same < 0.55, "In a new test, the cards should be shuffled again. Put the name of the test into the hash."
      evens = one[::2].count("A") / 10_000
      assert 0.45 < evens < 0.55, "Even and odd users should both be split half and half."
      assert group("abc", "one") in "AB", "Ids can be text, too."
      assert split_ok(50_200, 49_800) is True, "50,200 of 100,000 is within the normal range (± 474)."
      assert split_ok(52_000, 48_000) is False, "52,000 of 100,000 is far outside. Something is wrong with this test."
      assert split_ok(48_000, 52_000) is False, "Look in both directions."
    hints:
      - "`hashlib.sha256(text.encode()).hexdigest()` gives a long hexadecimal number as text."
      - "`int(h, 16)` turns it into a number. Then take `% 2`."
      - "For the split: `abs(a - n / 2) <= 3 * (n / 4) ** 0.5`."
reasoning:
  - kind: better
    prompt: "The team wants to compare \"users who used the new filter\" with \"users who didn't\", inside a running A/B test. What do you suggest?"
    choices:
      - text: "Good, that shows the effect most clearly."
        why: "Those who use the filter wanted to buy already."
      - text: "Compare everybody assigned to A with everybody assigned to B."
        correct: true
        why: "Only there did chance decide. The effect looks smaller, but it's real."
      - text: "Leave out B."
        why: "Then there's nothing to compare with."
    takeaway: "One difference, one number, written down before you start."
video:
  why:
    - show: "Two plants on the windowsill"
      say: "You want to know if plant food works. So you buy two plants. One gets the food, and stands by the window. The other one gets nothing, and stands in the corner. And after a month you say, look, it works! Well. The food, or the light? In a fair test, only one single thing's allowed to be different."
  how:
    - show: "Write the letter first"
      say: "Before you begin, write a letter to yourself. I believe that a shorter form brings more sign ups. I'll look at sign ups per visitor. I'll stop on the twentieth. And if complaints go up, I'll stop earlier. Then seal it. When the numbers come in, you'll be tempted to change your mind, and the letter will remind you."
      points: ["What I believe", "The one number", "What mustn't get worse", "How many people, until when"]
    - show: "Same person, same side"
      say: "Then, who sees what? It has to be chance. But the same person must always end up on the same side. If you see the long form today and the short one tomorrow, then you're confused, and so's my data. So we don't roll a die on each visit. We calculate it from your user number. It looks random, but it's always the same."
    - show: "Fair in every test"
      say: "And there's a trap. If you use only the user number, then the same people are always in the new group, in every test. They're your guinea pigs for ever. So mix in the name of the test as well. Then the cards are shuffled again each time."
    - show: "Count the heads"
      say: "And before you look at who's won, count the heads. You wanted half and half. You've got fifty two and forty eight, out of a hundred thousand. Doesn't sound bad? It's terrible. Something's losing people on one side. Perhaps the new page crashes on old phones. And then you're comparing survivors with everybody."
  recap:
    - show: "Boring is good"
      say: "A well prepared test's rather boring to run. You wait, and you don't touch anything. That's how you can tell that it's a good one."
---
## Why

An experiment is only as good as its preparation. Afterwards you can't repair it: neither a bad split nor a forgotten metric.

```guess
q: "Users are assigned by `user_id % 2`. In every test, the even ones get the new version. What's the problem?"
options:
  - "None, it's half and half"
  - "The groups are the same in each test, so effects of earlier tests carry over"
  - "Even numbers are more common"
answer: 1
why: "If the last test annoyed the even users, they behave differently in the next one, too. Mix the name of the test into the hash."
```

## What

| Decide beforehand | Example |
|---|---|
| Hypothesis | A shorter form lowers the effort, so more people finish it |
| Unit | A person (not a visit) |
| Main metric | Sign-ups per visitor within 7 days |
| Guardrails | Complaints, load time, cancellations |
| Size and duration | 7,000 per group, two full weeks |
| Decision rule | Launch if the interval is above 0 and no guardrail breaks |

**Assignment:** `hash(test name + user id)` gives an even number between 0 and 1. Below 0.5 is A, the rest is B. It needs no table and gives the same answer everywhere.

## How

**Sample ratio check:** with `n` people and a planned half, the count in A should be within about `n/2 ± 3 × √(n/4)`. For 100,000 people that's 50,000 ± 474. 52,000 is miles outside.

Typical causes of a broken split: redirects that lose people, crashes in one version, bots, or an event that's recorded on only one side.

**When people influence each other** (chat, marketplaces, riders), randomising single users doesn't work: whole cities or time slots have to be assigned.

## Gotcha

Count everybody who was **assigned**, not only those who really used the new feature. The ones who use it are the keen ones. Leave the others out, and you lose the fairness that chance gave you.
