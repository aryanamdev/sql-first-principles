---
title: "Build it: a list that grows"
module: 1
minutes: 11
keyidea:
  - "An array sits in **one block** of memory. That's why any position can be reached in one step."
  - "A dynamic array **doubles** its space when it's full, so appending costs one step on average."
  - "Inserting or removing at the **front** moves everything: `O(n)`."
code:
  - title: "your own dynamic array"
    prompt: |
      `Block(n)` is a fixed piece of memory with `n` places. Complete the class `Growing`:

      - `append(x)` adds at the end. If the block is full, take one **twice** as large and copy everything.
      - `get(i)` returns item `i`, and raises an `IndexError` if it doesn't exist.
      - `insert_front(x)` puts `x` at position 0 and moves all the others.
    starter: |
      class Block:
          writes = 0
          def __init__(self, n): self.n, self._cells = n, [None] * n
          def read(self, i): return self._cells[i]
          def write(self, i, x): Block.writes += 1; self._cells[i] = x

      class Growing:
          def __init__(self):
              self.block, self.size = Block(1), 0

          def append(self, x):
              pass

          def get(self, i):
              return self.block.read(i)

          def insert_front(self, x):
              pass

      g = Growing()
      for x in range(1000): g.append(x)
      print("size:", g.size, " room for:", g.block.n, " writes:", Block.writes)
    solution: |
      class Block:
          writes = 0
          def __init__(self, n): self.n, self._cells = n, [None] * n
          def read(self, i): return self._cells[i]
          def write(self, i, x): Block.writes += 1; self._cells[i] = x

      class Growing:
          def __init__(self):
              self.block, self.size = Block(1), 0

          def append(self, x):
              if self.size == self.block.n:
                  bigger = Block(2 * self.block.n)
                  for i in range(self.size):
                      bigger.write(i, self.block.read(i))
                  self.block = bigger
              self.block.write(self.size, x)
              self.size += 1

          def get(self, i):
              if not 0 <= i < self.size:
                  raise IndexError(i)
              return self.block.read(i)

          def insert_front(self, x):
              self.append(None)
              for i in range(self.size - 1, 0, -1):
                  self.block.write(i, self.block.read(i - 1))
              self.block.write(0, x)

      g = Growing()
      for x in range(1000): g.append(x)
      print("size:", g.size, " room for:", g.block.n, " writes:", Block.writes)
    tests: |
      g = Growing(); Block.writes = 0
      for x in range(1000): g.append(x)
      assert g.size == 1000, "After 1,000 appends, size should be 1000."
      assert [g.get(i) for i in (0, 1, 500, 999)] == [0, 1, 500, 999], "get should return the items in the order in which they were added."
      assert Block.writes < 3000, f"{Block.writes:,} writes for 1,000 items is too many. Double the size of the block when it's full."
      assert g.block.n == 1024, "Starting from 1 and doubling, there should be room for 1,024 items."
      for bad in (1000, 1010, -1):
          try: g.get(bad); ok = False
          except IndexError: ok = True
          assert ok, f"get({bad}) should raise an IndexError, even if the block has a place there."
      g = Growing()
      for x in "abc": g.insert_front(x)
      assert [g.get(i) for i in range(g.size)] == ["c", "b", "a"], "insert_front should move all the others by one: c, b, a."
    hints:
      - "In `append`: if `size == block.n`, create `Block(2 * n)` and copy, then write."
      - "In `insert_front`: make room first (`self.append(None)`), then shift from the back to the front."
      - "If you shift from the front, you overwrite items that you still need."
reasoning:
  - kind: bug
    prompt: "A program reads 2 million lines and does `lines.insert(0, line)`, because the newest should come first. It takes hours. What's the fix?"
    choices:
      - text: "A faster disk."
        why: "The disk isn't the problem."
      - text: "`append` each line and call `reverse()` once at the end."
        correct: true
        why: "`insert(0)` moves everything each time: altogether 2 trillion steps. Appending and reversing once takes about 4 million."
      - text: "Use several threads."
        why: "Dividing 2 trillion steps by 8 is still far too many."
    takeaway: "Add at the end, double when full, and leave the front alone."
video:
  why:
    - show: "Seats in a cinema"
      say: "You've booked five seats next to each other in the cinema. Row F, seats one to five. Then a sixth friend wants to come, and seat six is taken. What now? You can't be split up. So all of you stand up, and look for a row with more space. That's precisely what a list does."
  how:
    - show: "Why next to each other?"
      say: "Why do they insist on sitting together? Because then I can find anyone at once. Seat one's here, each seat's this wide, so the fourth one's exactly there. I don't have to walk along the row. That's why you can jump to any place in a list in a single step."
      points: ["Start + 4 × width", "One step, no searching"]
    - show: "How many seats to book?"
      say: "Now, how many seats should the new row have? If you take just one more, then you'll have to move again with the next friend. And again. That's awful. So you take twice as many. It feels wasteful. But now you've got peace for quite a while."
      points: ["Full at 4: move to 8", "Full at 8: move to 16", "Moves get rarer and rarer"]
    - show: "Add it up"
      say: "Let's count. For a thousand friends, you've moved at two, four, eight, and so on. Altogether that's around a thousand moves of a person. A thousand friends, a thousand moves. So on average, about one each. That's what they mean by the ugly word, amortised."
    - show: "Never at the front"
      say: "And one thing's always expensive. Someone wants to sit at the front, in seat one. Then everybody has to shift over by one. Every single time. If you need to do that often, then don't take a list. Take a queue."
  recap:
    - show: "Build one"
      say: "You'll build one of these in the exercise, with fixed blocks. After that, you'll look at the word append with quite different eyes."
---
## Why

The list is the most used structure of all. Knowing what it does behind the scenes explains why `append` is fast, `insert(0, x)` is slow, and why memory sometimes jumps.

```guess
q: "A list grows by exactly 1 place each time it's full. What do 10,000 appends cost, counted in copied items?"
options:
  - "About 10,000"
  - "About 50 million"
  - "None"
answer: 1
why: "With every append, everything is copied: 1 + 2 + 3 + … + 9,999 ≈ 50 million. By doubling, it's fewer than 20,000."
```

## What

| Operation | Cost | Why |
|---|---|---|
| `xs[i]` | `O(1)` | Address = start + i × size |
| `xs.append(x)` | `O(1)` on average | Rarely has to move |
| `xs.pop()` | `O(1)` | Nobody has to shift |
| `xs.insert(0, x)`, `xs.pop(0)` | `O(n)` | All the others shift |
| `x in xs` | `O(n)` | Looks at each one |
| `xs[a:b]` | `O(b − a)` | Copies |

**Amortised** means: averaged over many operations. A single append may be expensive, but the expensive ones are so rare that it balances out.

## How

Why doubling works: before the block of size `n` is full, there were copies of 1, 2, 4, … , n/2 items. Together that's less than `n`, plus the last move of `n` items. So `n` appends need fewer than `2n` copies in total, about two for each.

Python grows by about one eighth instead of doubling. That saves memory, and still any fixed **factor** gives `O(1)` on average. A fixed **number** (such as 100 more each time) doesn't.

## Gotcha

"On average" can hurt if single delays matter. One append in a list with 100 million items may suddenly take a noticeable moment. If you know the size beforehand, reserve the space: `[0] * n`.
