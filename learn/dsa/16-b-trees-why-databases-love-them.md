---
title: "B-trees: why databases love them"
module: 3
minutes: 10
keyidea:
  - "Disks deliver whole **pages**. So put hundreds of keys into one node, not one."
  - "Three or four levels are enough for **billions** of rows."
  - "The leaves are linked: find the start, then simply read on. That makes **ranges** fast."
code:
  - title: "find it with few page reads"
    prompt: |
      The tree below is stored in `PAGES`. `read(page)` fetches one and counts the trips. An inner page has `keys` and `children`: child `i` contains everything **smaller** than `keys[i]`, and the last child all the rest. A leaf has `rows` (sorted) and `next` (the next leaf or `None`).

      - `levels(entries, per_page)`: how many levels are needed so that `per_page ** levels ≥ entries`? At least 1.
      - `find_range(low, high)`: all rows from `low` to `high` (both included). Go down once, then follow `next`.
    starter: |
      TRIPS = []
      PAGES = {
          "root": {"keys": [40, 80], "children": ["a", "b", "c"]},
          "a": {"keys": [20], "children": ["a1", "a2"]},
          "b": {"keys": [60], "children": ["b1", "b2"]},
          "c": {"keys": [90], "children": ["c1", "c2"]},
          "a1": {"rows": [5, 10, 15], "next": "a2"}, "a2": {"rows": [20, 30], "next": "b1"},
          "b1": {"rows": [40, 45, 55], "next": "b2"}, "b2": {"rows": [60, 70], "next": "c1"},
          "c1": {"rows": [80, 85], "next": "c2"},    "c2": {"rows": [90, 95, 99], "next": None},
      }
      def read(page):
          TRIPS.append(page)
          return PAGES[page]

      def levels(entries, per_page):
          return 0

      def find_range(low, high):
          return []

      print("levels for a billion:", levels(10**9, 2), "or", levels(10**9, 500))
      print(find_range(42, 65), "trips:", TRIPS)
    solution: |
      TRIPS = []
      PAGES = {
          "root": {"keys": [40, 80], "children": ["a", "b", "c"]},
          "a": {"keys": [20], "children": ["a1", "a2"]},
          "b": {"keys": [60], "children": ["b1", "b2"]},
          "c": {"keys": [90], "children": ["c1", "c2"]},
          "a1": {"rows": [5, 10, 15], "next": "a2"}, "a2": {"rows": [20, 30], "next": "b1"},
          "b1": {"rows": [40, 45, 55], "next": "b2"}, "b2": {"rows": [60, 70], "next": "c1"},
          "c1": {"rows": [80, 85], "next": "c2"},    "c2": {"rows": [90, 95, 99], "next": None},
      }
      def read(page):
          TRIPS.append(page)
          return PAGES[page]

      def levels(entries, per_page):
          n, room = 1, per_page
          while room < entries:
              room *= per_page
              n += 1
          return n

      def find_range(low, high):
          page = read("root")
          while "children" in page:
              i = sum(low >= k for k in page["keys"])
              page = read(page["children"][i])
          out = []
          while True:
              out += [r for r in page["rows"] if low <= r <= high]
              if page["rows"][-1] > high or page["next"] is None:
                  return out
              page = read(page["next"])

      print("levels for a billion:", levels(10**9, 2), "or", levels(10**9, 500))
      print(find_range(42, 65), "trips:", TRIPS)
    tests: |
      assert levels(10**9, 2) == 30 and levels(10**9, 500) == 4, "A billion entries need 30 levels with 2 per page and 4 with 500."
      assert levels(1, 500) == 1 and levels(500, 500) == 1 and levels(501, 500) == 2, "500 entries fit on one level, 501 need two."
      def go(a, b): TRIPS.clear(); return find_range(a, b), list(TRIPS)
      r, t = go(42, 65)
      assert r == [45, 55, 60], "From 42 to 65: 45, 55, 60."
      assert t == ["root", "b", "b1", "b2"], f"Expected the trips root, b, b1, b2. You made {', '.join(t)}."
      r, t = go(40, 40)
      assert r == [40] and t[:3] == ["root", "b", "b1"], "40 isn't smaller than the key 40, so it's in the second child."
      assert len(t) == 3, "After 45 in the same leaf you know that there can't be any more: 3 trips are enough."
      r, t = go(5, 99)
      assert r == sorted(x for p in PAGES.values() for x in p.get("rows", [])), "The whole range should return all rows."
      assert len(t) == 8, "For the whole range: 2 trips down, then the 6 leaves one after the other."
      assert go(16, 19)[0] == [], "Between 16 and 19 there's nothing."
    hints:
      - "Which child? The number of keys that are less than or equal to `low`."
      - "In the leaf: collect the hits. Stop if the last row is greater than `high`, or there's no next one."
      - "For `levels`, multiply by `per_page` until there's enough room."
reasoning:
  - kind: better
    prompt: "An `orders` table uses random UUIDs as its primary key. With more data, inserting gets slower and slower. Why?"
    choices:
      - text: "UUIDs are too long to compare."
        why: "They're a little longer, but that isn't the main reason."
      - text: "Each new row belongs on a random page, so more and more pages have to be fetched and split."
        correct: true
        why: "With ids that increase over time, new rows always go to the end, on a page that's already in memory."
      - text: "Databases can't handle UUIDs."
        why: "They can. UUIDv7 even solves this problem."
    takeaway: "Few trips, full pages, leaves in a row."
video:
  why:
    - show: "The phone book, in chapters"
      say: "Imagine a phone book with a billion names. You'd open it in the middle, then again, thirty times. If each time you had to run down to the cellar for the page, then thirty's a lot. So you make a table of contents. One page, with five hundred entries. That tells you which chapter. And there, another page. After three or four trips you're there."
  how:
    - show: "A trip to the cellar"
      say: "Because that's how a disk works. It never brings you a single word, it always brings you a whole page. The trip's expensive. Reading the page isn't. So squeeze as much onto each page as you can."
      points: ["A step in memory: 100 nanoseconds", "A trip to the SSD: about 1,000 times longer", "So: fewer trips"]
    - show: "Fat, not tall"
      say: "A binary tree puts one name in each box, and asks, left or right? Thirty trips. A B tree puts hundreds in each box, and asks, which of these five hundred doors? Three or four trips, and the first page or two are always lying on your desk anyway."
      points: ["2 doors: 30 levels", "500 doors: 4 levels"]
    - show: "Read on"
      say: "And down at the bottom, all of the pages are in order, and each one knows the next. So if you're looking for everything between March and April, you find the first of March, and then you simply turn the pages. That's why between is so fast."
    - show: "When a page is full"
      say: "And if a page is full? Then it's torn in two, and the table of contents gets another entry. It grows from the bottom to the top. That's why it never turns into a stick. All leaves are always at the same depth."
  recap:
    - show: "So that's your index"
      say: "When you write create index, you're building exactly this. And now you also know why a phone book sorted by surname doesn't help you if you only know the first name."
---
## Why

Every relational database uses B-trees for its indexes. If you know how they work, you know which queries will be fast, without trying them out.

```guess
q: "An index on `(city, date)` exists. Which query can use it well?"
options:
  - "`WHERE date = '2026-03-01'`"
  - "`WHERE city = 'Pune' AND date > '2026-03-01'`"
  - "`WHERE city LIKE '%une'`"
answer: 1
why: "It's sorted by city first, and by date within each city. With a city, everything you want is next to each other. Without one, or without the beginning of the word, the order doesn't help much."
```

## What

| Entries per page | Levels for 1 billion rows |
|---|---|
| 2 (binary) | 30 |
| 100 | 5 |
| 500 | 4 |

A page in Postgres has 8 KB. With short keys, a few hundred entries fit on it.

**B+ tree**, the usual form: the upper levels contain only signposts, and all the real entries are in the leaves. The leaves are linked to each other.

**Splitting:** if a leaf is full, it's divided in the middle, and the middle key moves up. If the parent is full as well, it's split too. Only if the root splits does the tree gain a level.

## How

What follows from this for your work:

- **Short keys** are better: more fit on a page.
- **Random ids** (UUIDv4) scatter new rows over all pages. Ids that increase with time (`bigint`, UUIDv7) always write at the end.
- **Every index costs** when writing, because it has to be kept in order too.
- `ORDER BY` and `BETWEEN` on the indexed column come almost for free.

**The alternative, LSM trees** (Cassandra, RocksDB): first collect in memory, then write sorted files and merge them later. Faster to write, a bit slower to read.

## Gotcha

For a large part of the table, the database ignores your index, and that's right. Jumping back and forth for 40% of the rows is slower than reading everything once from front to back.
