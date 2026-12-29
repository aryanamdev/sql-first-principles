---
title: "Build it: a hash map with collisions"
module: 2
minutes: 12
keyidea:
  - "Position = `hash(key) % number of buckets`. Two keys in one bucket are a **collision**."
  - "Chaining: each bucket holds a short list. Always compare the **key**, not only the hash."
  - "When it gets too full, **double** the buckets and put everything in again."
code:
  - title: "your own dict"
    prompt: |
      Complete the class `Map` with chaining.

      - `set(key, value)` adds a new entry or replaces an old one.
      - `get(key, default=None)` returns the value or the default.
      - `remove(key)` deletes the entry, if there is one.
      - When `size` is greater than `0.75 × number of buckets`, double the buckets and place everything again.
    starter: |
      class Map:
          def __init__(self):
              self.buckets = [[] for _ in range(8)]
              self.size = 0

          def set(self, key, value):
              self.buckets[hash(key) % len(self.buckets)] = [(key, value)]    # what about collisions?

          def get(self, key, default=None):
              return default

          def remove(self, key):
              pass

      m = Map()
      m.set(1, "one"); m.set(9, "nine")          # both land in bucket 1
      print(m.get(1), m.get(9))
    solution: |
      class Map:
          def __init__(self):
              self.buckets = [[] for _ in range(8)]
              self.size = 0

          def _bucket(self, key):
              return self.buckets[hash(key) % len(self.buckets)]

          def set(self, key, value):
              bucket = self._bucket(key)
              for i, (k, _) in enumerate(bucket):
                  if k == key:
                      bucket[i] = (key, value)
                      return
              bucket.append((key, value))
              self.size += 1
              if self.size > 0.75 * len(self.buckets):
                  entries = [e for b in self.buckets for e in b]
                  self.buckets = [[] for _ in range(2 * len(self.buckets))]
                  for k, v in entries:
                      self._bucket(k).append((k, v))

          def get(self, key, default=None):
              for k, v in self._bucket(key):
                  if k == key:
                      return v
              return default

          def remove(self, key):
              bucket = self._bucket(key)
              for i, (k, _) in enumerate(bucket):
                  if k == key:
                      del bucket[i]
                      self.size -= 1
                      return

      m = Map()
      m.set(1, "one"); m.set(9, "nine")          # both land in bucket 1
      print(m.get(1), m.get(9))
    tests: |
      m = Map(); m.set(1, "one"); m.set(9, "nine")
      assert (m.get(1), m.get(9)) == ("one", "nine"), "1 and 9 share a bucket. Both must survive, and you have to compare the key."
      m.set(1, "ONE")
      assert m.get(1) == "ONE" and m.size == 2, "Setting the same key again replaces the value. The size stays at 2."
      assert m.get(17) is None and m.get(17, "?") == "?", "If a key is missing, return the default, even if its bucket isn't empty."
      m.remove(1); m.remove(1)
      assert m.get(1) is None and m.get(9) == "nine" and m.size == 1, "remove should delete only this one key. Removing a missing key does nothing."
      m = Map()
      for i in range(1000): m.set(f"user{i}", i)
      assert m.size == 1000 and all(m.get(f"user{i}") == i for i in range(1000)), "After growing, every key must still be found. Place them again with the new number of buckets."
      assert len(m.buckets) == 2048, f"With 1,000 entries there should be 2,048 buckets, but there are {len(m.buckets)}. Double as soon as size > 0.75 × buckets."
      m.set("n", None); assert m.get("n", "default") is None, "A stored None is a value, not a missing key."
    hints:
      - "A small helper `_bucket(key)` saves you from writing the calculation four times."
      - "Go through the bucket and compare `k == key`, before you append."
      - "When growing: collect all the entries, create new buckets, and sort everything in again."
reasoning:
  - kind: bug
    prompt: "A program stores `hash(email)` as an id in the database. After a restart it finds no user any more. Why?"
    choices:
      - text: "The database has lost the data."
        why: "The rows are all there."
      - text: "Python's `hash()` for text changes with every start."
        correct: true
        why: "It's protection against attacks. For permanent ids use a real id or `hashlib`."
      - text: "Collisions."
        why: "They'd affect a few users at most, not everyone."
    takeaway: "Collisions are normal. Compare the key, and grow in time."
video:
  why:
    - show: "Birthdays"
      say: "There are twenty three people in a room. What's the chance that two have the same birthday? Most people say, tiny. It's over fifty percent! And that's why collisions aren't bad luck. They're guaranteed. So a good hash map doesn't try to avoid them. It lives with them."
  how:
    - show: "Eight letterboxes"
      say: "So let's build one. We've got eight letterboxes. Priya's hash is some enormous number. Divide it by eight, and take the remainder. Box five. Then comes Rahul. Also box five. Fine. We put both letters in, each with its name on it."
      points: ["Hash of the name", "Remainder by 8", "Box 5: Priya, Rahul"]
    - show: "Read the name on it"
      say: "When somebody asks for Rahul, you go to box five, and there are two letters. Now you have to read the names. Never say, there's something in box five, that'll be the one. That's the mistake that everybody makes the first time."
    - show: "When it gets crowded"
      say: "With a thousand letters in eight boxes, you'd be searching for ages again. So we watch how full it is. When there are more than three quarters as many letters as boxes, we get twice as many boxes."
      points: ["Letters ÷ boxes: the load factor", "Above 0.75: double", "Then sort all the letters again"]
    - show: "Why sort them again?"
      say: "And why do they all have to be sorted again? Because the remainder changes. Thirteen divided by eight leaves five. Divided by sixteen, it leaves thirteen. If you forget that, then Priya's letter's still lying in the old box, and nobody will ever find it."
  recap:
    - show: "You've built a dict"
      say: "When you've finished the exercise, you'll have built what Python calls a dict. That one's cleverer in the details. But it's got no secrets from you any more."
---
## Why

Hash maps are in every program, and "O(1)" sounds like magic. If you've built one, you know when it stops being true.

```guess
q: "1,000 keys land in 1,000 buckets at random. Is there exactly one in each?"
options:
  - "Yes, nearly always"
  - "No: about 37% stay empty, and some hold three or four"
  - "They all land in one bucket"
answer: 1
why: "Random isn't the same as even. The chance that a bucket stays empty is (1 − 1/1000)¹⁰⁰⁰ ≈ 37%. That's why every hash map needs a plan for collisions."
```

## What

```
hash("Priya") = 8213745       8213745 % 8 = 1

bucket 0:
bucket 1:  ("Priya", 42) → ("Rahul", 17)
bucket 2:  ("Asha", 9)
```

| Method | On a collision | Used by |
|---|---|---|
| **Chaining** | A small list (or a tree) per bucket | Java `HashMap` |
| **Open addressing** | Try the next places by a fixed rule | Python `dict`, many modern libraries |

Average cost: 1 + load factor. With 0.75, that's fewer than two comparisons, however many entries there are.

## How

**A good hash function**

- gives the same result for the same key,
- scatters similar keys widely (`user1`, `user2`),
- is quick.

**A key as an object:** if two objects are equal (`__eq__`), they must have the same hash (`__hash__`). If you define only one of the two, you'll lose entries.

**Attacks:** if someone knows your hash function, they can send thousands of keys that all end up in one bucket. `O(1)` becomes `O(n)`, and the server stands still. That's why Python mixes a random secret into the hash of text, and why `hash("a")` is different on each start.

## Gotcha

So never store Python's `hash()` in a file or a database. Tomorrow it'll be a different number. For something permanent, use `hashlib`.
