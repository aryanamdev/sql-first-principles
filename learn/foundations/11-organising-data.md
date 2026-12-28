---
title: "Organising data: lists, maps and records"
module: 3
minutes: 9
keyidea:
  - A **list** keeps items in order. Finding one item means scanning, which is slow for big lists.
  - A **map** (dictionary, hash map) finds a value by its key in about one step, whatever the size.
  - A **record** groups the fields of one thing (an order's id, amount, status). A **table** is a list of records.
  - Choosing the structure is choosing which questions will be **cheap**.
reasoning:
  - kind: tool
    prompt: |
      A ride app must answer, millions of times a day: *"Given a rider's id, what's their current location?"* Which structure fits?
    choices:
      - text: "A list of (rider_id, location) pairs, scanned from the start."
        why: With a million riders, each lookup could scan a million entries. Far too slow at that volume.
      - text: "A map from rider_id to location."
        correct: true
        why: |
          A map (hash map) jumps straight to the key. Lookup cost stays about the same whether you have a thousand riders or ten million. Systems like Redis are, at heart, giant shared maps.
      - text: "A list sorted by location."
        why: Sorting by location helps questions about location ("who is near here?"), not lookups by rider id.
    takeaway: |
      Start from the question you must answer most often, then pick the structure that makes that question cheap.
video:
  why:
    - show: "The coat check"
      say: "You leave your coat at a wedding hall, and they give you a tag. Number forty one. When you come back, nobody goes through every coat. They walk straight to hook forty one. Remember that, because it's the best idea in this lesson."
    - show: "A pile of receipts"
      say: "A pile of a million receipts is useless until it's organised. And how you organise it decides which questions are quick, and which are painful."
  how:
    - show: "Lists keep order"
      say: "A list keeps items in order. Great for going through everything. Slow for finding one item, because you have to scan."
    - show: "Maps jump to the key"
      say: "A map pairs keys with values. Rider R102 is in Andheri. Finding by key takes about one step, whether you have a thousand riders or ten million."
      code: |
        { 'R102': 'Andheri', 'R205': 'Powai' }
    - show: "How a map is so fast"
      say: "How? It runs the key through a hash function that turns it into a number, and uses that number as the position. Same key, same spot. No searching."
    - show: "Start from the question"
      say: "So start from the question you'll ask most often. Find by key? A map. Have I seen this before? A set. Everything in a date range? Something sorted."
    - show: "What do you give up?"
      say: "Nothing's free, though. Hooks are wonderful if you've got the number. But if you say, show me all the coats, shortest to longest, the hooks are no help at all. You'd want a sorted rail for that."
  recap:
    - show: "Structure decides cost"
      say: "Choosing a data structure is choosing which questions will be cheap."
    - show: "Sometimes keep two"
      say: "And real systems often keep the same data in two structures, each good at a different question."
    - show: "What will they ask for?"
      say: "So don't start with, which structure is best? Start with, what's the question I'll be asked a thousand times a day? Then make that one easy."
---
## Why

Data only becomes useful when you can find things in it. A pile of a million receipts is useless until it's organised, and *how* you organise it decides which questions are quick and which are painful. That decision is called choosing a **data structure**.

```guess
q: "You often ask: \"Where is rider R102 right now?\" Which structure answers fastest?"
options:
  - "A list of all riders"
  - "A map from rider number to place"
  - "A sorted list of places"
answer: 1
why: "A map finds a key in about one step. In a list, you'd have to go through the riders one by one."
```

## What

Four structures cover most of everyday engineering:

- **List (array):** items in order: `[order1, order2, order3]`. Great for "go through everything" and "give me the 5th". Slow for "find the one with id 7,341" (you have to scan).
- **Map (dictionary / hash map):** pairs of key → value: `{"R102": "Andheri", "R205": "Powai"}`. Finding by key takes about one step, however big it gets.
- **Set:** a map with only keys. Perfect for "have I seen this before?" (duplicates, visited pages).
- **Record (object, struct, row):** the fields that describe one thing: `{id: 7341, amount: 499, status: "delivered"}`.

A database **table** is a list of records, plus **indexes** that act like maps from a column's value to the matching rows.

## How

How can a map find something in "one step"? It runs the key through a **hash function** that turns it into a number, and uses that number as the position in an array. The same key always gives the same position, so the map goes straight there instead of searching. (Two keys landing on the same spot, a *collision*, is handled with a small extra step.)

Choose by asking: *what will I do most often?*

| Most common question | Good structure |
|---|---|
| Go through everything in order | List |
| Find by an exact key | Map |
| Is X already there? | Set |
| Find the smallest / next in line | Heap (priority queue) |
| Find everything in a range (dates between, prices under) | Sorted structure (a tree, or a sorted index) |

You'll meet all of these properly in the Data Structures & Algorithms course. For now, the habit that matters is the question you ask first.

## Gotcha

A map has no useful order. If you need "the latest 10 orders", a map from order id to order won't help you; you need something sorted by time as well. Real systems often keep the same data in two structures, each good at a different question.
