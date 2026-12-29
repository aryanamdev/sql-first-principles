---
title: "Sets, counting and good keys"
module: 2
minutes: 10
keyidea:
  - "The art lies in choosing the **key**: what belongs together must produce the same key."
  - "Counting: a dict with numbers. Grouping: a dict with lists. Seen before: a set."
  - "Set operations (`&`, `|`, `-`) replace whole loops, and read like a sentence."
code:
  - title: "piles and runs"
    prompt: |
      Write

      - `same_letters(words)`: a list of groups (lists) of words made of the same letters, ignoring upper and lower case. Only groups with at least 2 words, in the order in which they first appear.
      - `longest_run(xs)`: the length of the longest run of neighbouring whole numbers, in any order: `[7, 3, 5, 4, 9]` contains 3, 4, 5. Don't sort.
    starter: |
      def same_letters(words):
          return []

      def longest_run(xs):
          return 0

      print(same_letters(["Listen", "tea", "silent", "eat", "house"]))
      print(longest_run([7, 3, 5, 4, 9]))
    solution: |
      def same_letters(words):
          groups = {}
          for w in words:
              groups.setdefault("".join(sorted(w.lower())), []).append(w)
          return [g for g in groups.values() if len(g) > 1]

      def longest_run(xs):
          there, best = set(xs), 0
          for x in there:
              if x - 1 not in there:            # x starts a run
                  end = x
                  while end + 1 in there:
                      end += 1
                  best = max(best, end - x + 1)
          return best

      print(same_letters(["Listen", "tea", "silent", "eat", "house"]))
      print(longest_run([7, 3, 5, 4, 9]))
    tests: |
      assert same_letters(["Listen", "tea", "silent", "eat", "house"]) == [["Listen", "silent"], ["tea", "eat"]], "Expected [['Listen', 'silent'], ['tea', 'eat']]."
      assert same_letters(["aab", "abb"]) == [], "'aab' and 'abb' don't have the same letters: the number of each counts, too."
      assert same_letters([]) == [], "No words, no groups."
      for xs, want in [([7, 3, 5, 4, 9], 3), ([], 0), ([5, 5, 5], 1), ([1, 2, 2, 3], 3), ([-1, 0, 1], 3), ([10, 30, 20], 1)]:
          assert longest_run(xs) == want, f"For {xs}, expected {want} but got {longest_run(xs)}."
      import time
      t = time.perf_counter(); longest_run(list(range(8_000)))
      assert time.perf_counter() - t < 1, "Correct, but too slow for a long run. Start counting only at x if x - 1 is missing."
    hints:
      - "The key is the word's sorted letters in lower case."
      - "`groups.setdefault(key, []).append(word)` creates the list the first time."
      - "In `longest_run`: only if `x - 1` isn't in the set does a run begin at `x`."
reasoning:
  - kind: data
    prompt: "You're matching two customer lists by email. Only 60% match, though it should be nearly all. What do you try first?"
    choices:
      - text: "Compare every pair for similarity."
        why: "With 100,000 customers each, that's 10 billion comparisons."
      - text: "Bring the key into one form (lower case, no spaces), then look at what's left over with `a - b`."
        correct: true
        why: "Most mismatches are only about spelling. The rest shows you what else is going on."
      - text: "Match by name."
        why: "Names are far less unique than emails."
    takeaway: "Two things belong together if they have the same key. Find the key."
video:
  why:
    - show: "Sorting socks"
      say: "You've got twenty single socks on the bed. How do you find the pairs? You could take one and compare it with all the others. Or you make little piles. Black ones, blue ones, striped ones. The pile that a sock belongs to, that's its key. And suddenly it's easy."
  how:
    - show: "What makes them the same?"
      say: "So the only real question's always, what makes two things the same? With socks, it's the pattern. With words made of the same letters, listen and silent, hm. How do you make one key out of those? Sort the letters. Then both of them become the same thing."
      points: ["listen → eilnst", "silent → eilnst", "Same key, same pile"]
    - show: "The key does the work"
      say: "That's the whole trick, and it works everywhere. Addresses that look different, but are the same? Everything in small letters, take out the spaces. Points on a line? Use the slope. Once you've found the right key, the rest is a loop."
    - show: "Who's missing?"
      say: "And sets can do something lovely. Who was here last month, and isn't this month? You don't need a loop. You say, last month minus this month. That's it. Who came both times? Put an and between them."
      points: ["March − April: they left", "April − March: they're new", "March & April: they stayed"]
  recap:
    - show: "Say the key aloud"
      say: "So before you write any code, finish this sentence. Two things belong together if they've got the same … If you know that word, you've solved it."
---
## Why

Finding duplicates, counting words, matching lists, grouping similar things: most everyday problems turn into a single pass once you know the key.

```guess
q: "You want to group words that consist of the same letters (\"listen\", \"silent\"). Which key fits?"
options:
  - "The first letter"
  - "The length of the word"
  - "The sorted letters"
answer: 2
why: "The key must be the same for all that belong together **and** different for all the others. Same length isn't enough: \"house\" and \"table\" would share a pile."
```

## What

| Question | Structure |
|---|---|
| Have I seen it? | `set` |
| How many of each? | `Counter(items)` |
| Which ones belong together? | `defaultdict(list)` |
| Where was it last? | dict: value → position |
| What do both lists share? | `set(a) & set(b)` |

Typical keys:

| Things that should count as equal | Key |
|---|---|
| Same letters | `"".join(sorted(word))` |
| Same email, written differently | `email.strip().lower()` |
| Same square on a map | `(int(lat * 100), int(lon * 100))` |
| Same set of products in any order | `frozenset(items)` |

## How

**The longest run of neighbouring numbers** in an unsorted list, without sorting: put them all into a set. A run starts at `x` only if `x − 1` is **missing**. From there, count upwards. Every number is touched at most twice, so it's `O(n)`.

That's a pattern worth remembering: ask only at the start of something, not everywhere.

## Gotcha

Sets have no order, and lists can't be keys, because they can change. Take `tuple(xs)` when the order matters and `frozenset(xs)` when it doesn't. And careful with `Counter`: a frozenset loses how often something appears.
