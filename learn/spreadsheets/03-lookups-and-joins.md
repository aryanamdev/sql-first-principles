---
title: "Lookups and joins"
module: 2
minutes: 9
keyidea:
  - "A lookup brings a column from one table into another using a **shared key**. It is a LEFT JOIN that keeps only the first match."
  - "Prefer `XLOOKUP` or `INDEX`/`MATCH`. `VLOOKUP` breaks when columns move, and defaults to approximate match."
  - "A missing match is information. Label it, count it, then decide."
reasoning:
  - kind: bug
    prompt: "You look up each order's customer city. Every order gets a city, but total sales for Pune look too low. The customer sheet has some customers listed twice, with an old and a new city. What happened?"
    choices:
      - text: "`XLOOKUP` doubled the sales."
        why: "A lookup never adds rows, so it can't double anything. A SQL join would have."
      - text: "The lookup took the first match, often the old city, and gave no sign that there were two."
        correct: true
        why: "Lookups assume the key is unique. Check with `COUNTIF`, then remove the outdated rows or keep the latest per customer."
      - text: "City names can't be looked up."
        why: "Any value can be returned by a lookup."
    takeaway: "A lookup answers with the first match. Make sure there is only one."
video:
  why:
    - show: "The phone book in your head"
      say: "You've got a list of orders, and each one just has a customer number. In another sheet, you've got numbers and names. So you do what anyone would. Look up the number, find the name, copy it across. Now do that eight hundred times."
  how:
    - show: "Say the lookup like a sentence"
      say: "A lookup is just that, written down. Take this number, find it in that column, and bring me back what's next to it. Three parts. What am I looking for, where should I look, and what do I bring back?"
      points: ["What: the customer number, A2", "Where: the number column", "Bring back: the name column"]
      code: |
        =XLOOKUP(A2, customers!A:A, customers!B:B, "not found")
    - show: "The old one has a trapdoor"
      say: "You'll meet an older one called VLOOKUP, and it's in every office on earth. It has a trapdoor. If you forget its last little setting, it doesn't look for an exact match. It gives you something close. Close isn't good enough for a customer number."
      points: ["VLOOKUP(…, FALSE) means exact", "Leave it out: approximate", "And it counts columns by number"]
    - show: "You've met this before"
      say: "If you know some SQL, you've already recognised this. It's a left join. Every order stays, and we attach a customer. There's just one big difference. If there are two matches, a join gives you both. A lookup gives you the first one, and says nothing."
    - show: "Nobody found"
      say: "And what about the ones with no match? Lots of people wrap it up so that the error disappears, and there's a nice clean blank. Please don't hide it. Twenty orders from customers who don't exist is the most interesting thing on the page."
  recap:
    - show: "Check the key first"
      say: "So before any lookup, spend one minute on the key. Is it unique over there? Is it the same type on both sides? Text on one side and a number on the other will never match, however alike they look."
    - show: "Then count"
      say: "And when it's done, count the not founds. If you can explain every one of them, you're finished."
---
## Why

Facts live in different tables: orders here, customer names there. Copying by hand is slow and wrong within a week. A lookup does the matching and updates itself.

```guess
q: "The customer list contains number 1042 twice. What does a lookup for 1042 return?"
options:
  - "Both rows"
  - "An error"
  - "The first match, without any warning"
answer: 2
why: "A SQL join would return both. A lookup stays silent, so check whether the key is unique first."
```

## What

A lookup needs a **key** that exists in both tables.

```
=XLOOKUP(what, where_to_look, what_to_return, if_missing)
=XLOOKUP(A2, customers!A:A, customers!B:B, "not found")
```

`XLOOKUP` is in Microsoft 365, Excel 2021 and Google Sheets. In older Excel use:

```
=INDEX(customers!B:B, MATCH(A2, customers!A:A, 0))
```

`MATCH(…, 0)` finds the position, exact match only. `INDEX` returns the value at that position.

| | `VLOOKUP` | `XLOOKUP` |
|---|---|---|
| Default match | Approximate | Exact |
| Looks to the left | No | Yes |
| Breaks if a column is inserted | Yes | No |

## How

Compare it with SQL:

```sql
SELECT o.*, c.name
FROM orders o LEFT JOIN customers c ON c.id = o.customer_id;
```

Same idea, two differences. A join returns **every** match, a lookup only the **first**. And a join insists on types, while a spreadsheet lets `"1042"` (text) silently fail to match `1042` (number).

Before you look up:

1. **Is the key unique on the other side?** `=COUNTIF(customers!A:A, A2)` should be 1.
2. **Same type?** Convert both with `VALUE` or both to text.
3. **Clean?** `TRIM` both.

After: `=COUNTIF(D:D, "not found")`.

## Gotcha

`IFERROR(lookup, "")` hides every kind of error, including a misspelt sheet name. Use `XLOOKUP`'s own "if missing" argument or `IFNA`, which catch only "no match".
