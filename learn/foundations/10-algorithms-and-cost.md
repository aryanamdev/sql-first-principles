---
title: Algorithms and their cost
module: 2
minutes: 9
keyidea:
  - An **algorithm** is a precise recipe for solving a problem, step by step.
  - The same problem can have recipes with wildly different **costs**. What matters is how the cost **grows** as the input grows.
  - '**Big-O** describes that growth: O(n) grows with the data, O(n²) grows with its square, O(log n) barely grows at all.'
reasoning:
  - kind: fast
    prompt: |
      To find duplicate phone numbers among **1 million** signups, a script compares every number with every other number. It has been running for hours. What is the better recipe?
    choices:
      - text: "Run the same script on a computer twice as fast."
        why: Comparing every pair is about 500 billion comparisons. Twice as fast is still hours. The recipe is the problem.
      - text: "Go through the numbers once, putting each into a set (a hash set), and flag any number already seen."
        correct: true
        why: |
          Checking whether a value is in a hash set takes about the same time whether it holds ten items or ten million. One pass over a million numbers is a million cheap steps: seconds, not hours. That's O(n) instead of O(n²).
      - text: "Split the list into 10 parts and compare within each part."
        why: Faster, but wrong. Two duplicates in different parts would never be compared.
    takeaway: |
      When something is slow, ask how many steps it takes per item. Changing the recipe beats buying hardware.
video:
  why:
    - show: "The guessing game"
      say: "I'm thinking of a number between one and a hundred. You could guess one, then two, then three. Or you could say fifty, and I tell you higher or lower. Which of us goes home first?"
    - show: "Computers are fast, so why wait"
      say: "Computers do billions of steps a second. So why does anything take hours? Because some recipes do far more work than others, and the gap explodes as the data grows."
  how:
    - show: "Find a name in a phone book"
      say: "Find one name in a phone book of a million. Read every page, and it could take a million steps. Open the middle, throw away half, repeat, and it takes about twenty."
    - show: "Growth is what matters"
      say: "So we describe cost by how it grows. Looking at each item once grows with the data. Comparing every pair grows with its square. For a million items, that's a trillion steps."
      code: |
        O(n)       1,000,000 steps
        O(n log n) ~20,000,000
        O(n²)      1,000,000,000,000
    - show: "Count the loops"
      say: "A quick check: count the loops. A loop inside a loop over the same data is the shape to be suspicious of. Changing the recipe beats buying a faster computer."
    - show: "Small data hides everything"
      say: "And this is why it's sneaky. With ten items, both ways feel instant. Your slow version works beautifully on your laptop, and on demo day. Then a real customer shows up with half a million rows."
  recap:
    - show: "A precise recipe"
      say: "An algorithm is a precise recipe, and recipes differ hugely in cost."
    - show: "Ask how it grows"
      say: "And ask how the work grows as the data grows. That's what decides whether it survives real scale."
    - show: "Imagine ten times more"
      say: "So for anything you build, imagine ten times the data. Does it take ten times longer? Fine. A hundred times longer? You've got some thinking to do."
---
## Why

Computers are fast, so why does anything take long? Because some recipes do far more work than others, and the difference **explodes** as data grows. A method that's fine for 100 rows can take days for 10 million. Knowing this is the difference between an app that survives its first viral week and one that doesn't.

```guess
q: "You look for a name in a sorted phone book with a million entries, always opening the middle. How many looks do you need at most?"
options:
  - "About 20"
  - "About 1,000"
  - "500,000"
answer: 0
why: "Each look throws away half: 1,000,000 → 500,000 → 250,000 ... After 20 halvings, one name is left."
```

## What

An **algorithm** is a recipe precise enough for a machine: exact steps, in order, with a clear end.

We describe its cost not in seconds (which depend on the computer) but in **how the number of steps grows with the input size, n**:

| Name | Meaning | n = 1,000 | n = 1,000,000 |
|---|---|---|---|
| O(1) | same work, any size | 1 | 1 |
| O(log n) | halves the problem each step | ~10 | ~20 |
| O(n) | look at each item once | 1,000 | 1,000,000 |
| O(n log n) | good sorting | ~10,000 | ~20,000,000 |
| O(n²) | compare every pair | 1,000,000 | 1,000,000,000,000 |

## How

Look at the classic example: finding a name in a phone book of a million names.

- **Read every page** until you find it: up to a million steps. O(n).
- **Open the middle**, see if the name comes before or after, throw away half, repeat: about 20 steps. O(log n). This is **binary search**, and it only works because the book is sorted.

That second idea, *organise the data so you can skip most of it*, is exactly how database indexes work, and why a query can go from minutes to milliseconds by adding one.

A quick way to estimate cost: count the loops. One loop over the data is roughly O(n). A loop inside a loop over the same data is roughly O(n²), and that's the shape to be suspicious of.

## Gotcha

Big-O hides constants and small inputs. For 20 items, the "slow" recipe is often faster and simpler. Optimise when n is large or will grow, and measure before and after.
