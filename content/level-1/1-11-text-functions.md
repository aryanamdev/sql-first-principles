---
level: 1
title: Cleaning text with functions
example: |
  SELECT DISTINCT city, initcap(trim(city)) AS clean_city
  FROM customers
  ORDER BY clean_city;
predict:
  question: "`length()` counts characters, and a space is a character. What does this return?"
  sql: |
    SELECT length('MUMBAI ');
  kind: value
exercises:
  - prompt: |
      The city dashboard shows Mumbai three times. Return a **clean list of distinct cities**: Title Case (`Mumbai`), no stray spaces, **one row per real city**, and **leave out missing cities**.
    solution: |
      SELECT DISTINCT initcap(trim(city)) FROM customers WHERE city IS NOT NULL;
    hints:
      - "Clean each value first, then de-duplicate the cleaned values."
      - "trim() removes spaces; initcap() makes Title Case. Functions can be nested."
      - "SELECT DISTINCT initcap(trim(city)) FROM customers WHERE city IS NOT NULL;"
    explain: |
      `trim` runs first (inside), then `initcap`. `DISTINCT` then compares the **cleaned** values, so `Mumbai`, `mumbai` and `MUMBAI ` all become one `Mumbai`.
  - prompt: |
      Ops needs every customer who lives in **Mumbai, however it was typed**. Show **name and city**. This time, compare **cleaned** values with `=` instead of using a pattern.
    solution: |
      SELECT name, city FROM customers WHERE lower(trim(city)) = 'mumbai';
    hints:
      - "Normalise the column, then compare with a normalised constant."
      - "lower() and trim() can be nested."
      - "WHERE lower(trim(city)) = 'mumbai'"
    explain: |
      Cleaning both sides to the same shape (lowercase, no padding) makes `=` reliable, and unlike `ILIKE 'mumbai%'`, it won't accidentally match *Mumbai Suburban*.
  - prompt: |
      The partnerships team wants to know which **email domains** customers use. For every customer **with an email**, show the **email** and its **domain** (the part after `@`).
    solution: |
      SELECT email, split_part(email, '@', 2) FROM customers WHERE email IS NOT NULL;
    hints:
      - "split_part(text, delimiter, n) returns the n-th piece."
      - "Split on '@' and take piece 2."
      - "SELECT email, split_part(email, '@', 2) AS domain FROM customers WHERE email IS NOT NULL;"
    explain: |
      `split_part('aarav.sharma20@gmail.com', '@', 2)` → `gmail.com`. Pieces are numbered from 1.
keyidea:
  - Functions take values and return new values. They **never change the stored data**.
  - "`lower`, `upper`, `initcap`, `trim`, `length`, `replace`, `split_part`, `||`."
  - "Clean **both sides** before comparing: `lower(trim(col)) = 'mumbai'`."
  - "Most functions return NULL for NULL input, and `'a' || NULL` is NULL. `concat()` skips NULLs."
reasoning:
  - kind: tool
    prompt: |
      Cities are stored as 'Mumbai', 'mumbai' and 'MUMBAI ' (with a trailing space). Which condition finds **exactly** the Mumbai customers?
    choices:
      - text: "`city = 'Mumbai'`"
        sql: SELECT count(*) FROM customers WHERE city = 'Mumbai';
        why: Misses every other spelling (21 instead of 24).
      - text: "`city ILIKE 'mumbai%'`"
        why: Catches the variants, but would also match any city that merely **starts** with mumbai, like 'Mumbai Suburban'. Too loose.
      - text: "`lower(trim(city)) = 'mumbai'`"
        correct: true
        sql: SELECT count(*) FROM customers WHERE lower(trim(city)) = 'mumbai';
        why: Cleans both problems (case and spaces) and still demands an exact match. 24 customers.
    takeaway: |
      For messy text, **normalise then compare exactly** (`lower(trim(x)) = …`), and better still, clean the data at the source.
video:
  why:
    - show: "Mumbai, mumbai, MUMBAI"
      say: "You make a neat little sales report by city, and Mumbai shows up three times. Once normal, once in small letters, once shouting with a stray space at the end. Same city. Three rows. And three wrong numbers."
    - show: "Humans typed this"
      say: "And don't blame anyone. People type on phones, on trains, in a hurry. Real data is always a bit messy. Your job isn't to complain about it. Your job is to clean it as you read it."
  how:
    - show: "Trim, then lower"
      say: "You need two small tools here. Trim cuts off the spaces at the ends. Lower turns everything into small letters. Put one inside the other, and all three Mumbais become one."
      code: |
        SELECT lower(trim(city)) FROM customers;
    - show: "One blank spoils the label"
      say: "Here's a sneaky one, though. If you glue text together, and one piece is null, the whole thing turns into null. An entire label, gone, because one city was missing. The concat function is more forgiving. It just skips the gap."
  recap:
    - show: "Clean it before you count it"
      say: "So get into the habit. Before you group or compare any text a human typed, trim it and lower it. It costs you ten seconds, and saves you an awkward meeting."
---
## Why

`SELECT DISTINCT city FROM customers` shows `Mumbai`, `mumbai` and `MUMBAI `. A city-wise sales report would split Mumbai's numbers across three rows. Real data is typed by humans and imported from old systems, so it's **always** messy. You can clean it **as you read it**.

## What

A **function** takes input values and returns a new value: `lower('MUMBAI')` → `'mumbai'`. In a query, it runs **once per row**, like any expression.

| Function | Does | Example → result |
|---|---|---|
| `lower(t)` / `upper(t)` | change case | `lower('MuMbai')` → `mumbai` |
| `initcap(t)` | Title Case | `initcap('mumbai')` → `Mumbai` |
| `trim(t)` | strip spaces at both ends | `trim(' Pune ')` → `Pune` |
| `length(t)` | count characters | `length('Pune')` → `4` |
| `replace(t, a, b)` | swap text | `replace('a-b', '-', ' ')` → `a b` |
| `split_part(t, d, n)` | n-th piece split by d | `split_part('a@b.com','@',2)` → `b.com` |

Functions **nest**: the inner one runs first: `initcap(trim(city))`.

> **Mental model:** a function is a small machine on the assembly line: value in, new value out. The original row in the table never changes.


```viz
type: steps
steps:
  - caption: "Three spellings of one city. To =, they are three different values."
    say: "The same city, written three ways. You and I can see that. The computer can't."
    tables: [{name: customers, cols: [id, city], rows: [[1, Mumbai], [11, mumbai], [13, "MUMBAI "]]}]
  - caption: "trim(city) removes the stray space at the end."
    say: "Trim takes care of that stray space hiding at the end."
    tables: [{name: customers, cols: [id, "trim(city)"], rows: [[1, Mumbai], [11, mumbai], [13, MUMBAI]], highlight: [2]}]
  - caption: "lower(trim(city)): now all three are identical, so = 'mumbai' finds every one."
    say: "And lower makes everything small. Look at that. All three are finally the same."
    tables: [{name: customers, cols: [id, "lower(trim(city))"], rows: [[1, mumbai], [11, mumbai], [13, mumbai]], highlight: [0, 1, 2]}]
```

## How

```sql
SELECT DISTINCT city, initcap(trim(city)) AS clean_city FROM customers;
SELECT name FROM customers WHERE lower(trim(city)) = 'mumbai';
```

## Gotcha

**NULL in, NULL out.** `upper(NULL)` is NULL, and so is `'City: ' || NULL`. A whole label disappears because one part was missing. Use `concat('City: ', city)`, which treats NULL as empty, or `COALESCE` (Level 2).

Also: cleaning on every read is a band-aid. The real fix is cleaning data **on write**, with constraints (Level 4).
