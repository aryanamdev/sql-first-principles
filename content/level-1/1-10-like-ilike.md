---
level: 1
title: Pattern matching with LIKE and ILIKE
example: |
  SELECT name, email
  FROM customers
  WHERE email LIKE '%@gmail.com';
predict:
  question: "The product names include *Fountain Pen* (capital P). `LIKE` is case-sensitive. How many rows?"
  sql: |
    SELECT name FROM products WHERE name LIKE 'pen%';
  kind: rowcount
exercises:
  - prompt: |
      The partnerships team is talking to Yahoo. Show **name and email** of customers with a **yahoo.com** address.
    solution: |
      SELECT name, email FROM customers WHERE email LIKE '%@yahoo.com';
    hints:
      - "% matches any number of characters (including none)."
      - "The email must end with @yahoo.com."
      - "WHERE email LIKE '%@yahoo.com'"
    explain: |
      `'%@yahoo.com'` = anything, followed by exactly `@yahoo.com` at the end.
  - prompt: |
      Search box: a shopper typed **"pen"**. Return the **name** of every product containing *pen* **anywhere, in any case**.
    solution: |
      SELECT name FROM products WHERE name ILIKE '%pen%';
    hints:
      - "Anywhere means % on both sides."
      - "Any case means the case-insensitive version: ILIKE."
      - "SELECT name FROM products WHERE name ILIKE '%pen%';"
    explain: |
      `ILIKE` ignores case, and `%pen%` matches *pen* at the start, middle or end of the name.
  - prompt: |
      Find customers whose city is **Mumbai, however it's typed**: `Mumbai`, `mumbai`, `MUMBAI ` (with a trailing space). Show **name and city**.
    solution: |
      SELECT name, city FROM customers WHERE city ILIKE 'mumbai%';
    hints:
      - "Case varies, so use ILIKE."
      - "Some values have a trailing space, so an exact pattern 'mumbai' misses them."
      - "WHERE city ILIKE 'mumbai%'"
    explain: |
      `ILIKE` handles the case; the trailing `%` swallows the stray space. It works, but it's a band-aid: `'mumbai%'` would also match a city called *Mumbai Suburban*. The next lesson cleans values properly.
keyidea:
  - "`LIKE` matches patterns: `%` = any run of characters, `_` = exactly one character."
  - "`LIKE` is case-sensitive; Postgres's `ILIKE` is not."
  - "Without `%` or `_`, LIKE is just `=`."
  - "Leading `%` (`'%term'`) can't use a normal index: fine here, slow on 100M rows."
reasoning:
  - kind: fast
    prompt: |
      The search box runs `WHERE name ILIKE '%pen%'` on a 10-million-row products table, and it's slow. Which change actually makes it fast?
    choices:
      - text: "A normal index on `name`."
        why: |
          A B-tree index is sorted by the start of the text. A pattern that **starts with %** could match anywhere, so the sort order doesn't help and Postgres still reads every row.
      - text: "Switch to `LIKE` instead of `ILIKE`."
        why: "Makes it case-sensitive (and wrong for 'Pen') without fixing the leading-% problem."
      - text: "A trigram index (`CREATE INDEX … USING gin (name gin_trgm_ops)`, from the pg_trgm extension)."
        correct: true
        why: |
          A trigram index stores every 3-letter chunk of each name, so Postgres can find rows containing 'pen' anywhere without a full scan. It's the standard fix for "contains" search.
      - text: "`WHERE lower(name) LIKE '%pen%'`"
        why: "Same leading-% problem, plus a function on the column. Still a full scan."
    takeaway: |
      Ordinary indexes help with **prefixes** (`'pen%'`). For "contains" search, use a trigram or full-text index.
video:
  why:
    - show: "You remember part of it"
      say: "You know that feeling when you can't recall a film's name, but you're sure it had the word moon in it? Search boxes live on that feeling. People type a piece of what they want, and expect you to find the rest."
  how:
    - show: "The percent sign means anything"
      say: "Equals can't help here, because equals wants the whole thing. Like can. You write the piece you know, and use a percent sign for, anything can go here. Pen with a percent on both sides finds open, pencil, and spending."
      code: |
        WHERE name ILIKE '%pen%'
    - show: "The i is for ignore case"
      say: "Did you spot that extra i? Plain like cares about capital letters. I like doesn't. For anything a human typed, you almost always want the relaxed one."
    - show: "Try finding a word that ends in g"
      say: "Now, why is this slow on big tables? Take a dictionary, and find me every word that starts with g. Easy. Now find me every word that ends with g. You'd have to read the entire book. A percent sign at the front puts the database in the same spot."
  recap:
    - show: "Great for thousands, painful for millions"
      say: "So on a small table, use it freely. On a huge one, starting with a percent sign means reading everything, and that's when people reach for a proper search tool."
---
## Why

A shopper types *"pen"* into the search box. Ops wants every customer on *gmail*. You don't know the exact value: only part of it. `=` needs an exact match; you need a **pattern**.

## What

`LIKE` compares text with a pattern made of two wildcards:

| Wildcard | Matches | Example | Matches |
|---|---|---|---|
| `%` | any number of characters (even 0) | `'%Shoes'` | *Running Shoes* |
| `_` | exactly one character | `'_ug'` | *mug*, *bug* |

`LIKE` is **case-sensitive**. Postgres adds `ILIKE`: the same, but **case-insensitive**.

> **Mental model:** `%` is a stretchy blank; `_` is a single-letter blank in a crossword.


```viz
type: filter
condition: "name ILIKE '%pen%'"
table:
  name: products
  cols: [id, name]
  rows: [[19, Fountain Pen], [30, Pencil Set], [18, Notebook Pack], [31, Open Shelf]]
results: [true, true, false, true]
```

## How

```sql
WHERE email LIKE '%@gmail.com'      -- ends with
WHERE name  LIKE 'Smart%'           -- starts with
WHERE name  ILIKE '%pen%'           -- contains, any case
WHERE name  NOT LIKE '%Box%'        -- doesn't contain
```

## Gotcha

Patterns that **start** with `%` can't use an ordinary index, so Postgres has to read every row. On ShopKart's 24 products that's nothing. On a 100-million-row table it's a full scan on every keystroke of a search box. Real search uses dedicated tools (trigram indexes, full-text search), Level 4.
