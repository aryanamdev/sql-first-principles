---
level: 1
title: "NULL: the value that isn't there"
example: |
  SELECT id, name, email
  FROM customers
  WHERE email IS NULL;
predict:
  question: "Some customers have no email (NULL). How many rows does `= NULL` find?"
  sql: |
    SELECT * FROM customers WHERE email = NULL;
  kind: rowcount
exercises:
  - prompt: |
      The CRM team wants to collect missing emails. Show **id and name** of every customer **without an email**.
    solution: |
      SELECT id, name FROM customers WHERE email IS NULL;
    hints:
      - "= NULL never matches. There's a special operator."
      - "Use IS NULL."
      - "SELECT id, name FROM customers WHERE email IS NULL;"
    explain: |
      `IS NULL` is the only way to ask "is this missing?" It returns a real true or false, never unknown.
  - prompt: |
      Marketing wants every order that **used a coupon**: show **id and coupon_code**.
    solution: |
      SELECT id, coupon_code FROM orders WHERE coupon_code IS NOT NULL;
    hints:
      - "Orders without a coupon have coupon_code = NULL."
      - "The opposite of IS NULL is IS NOT NULL."
      - "SELECT id, coupon_code FROM orders WHERE coupon_code IS NOT NULL;"
    explain: |
      `IS NOT NULL` keeps rows that have *some* value, whatever it is.
  - prompt: |
      A campaign targets everyone **outside the city 'Mumbai'** (exact spelling), **including customers whose city is unknown**: they might not be in Mumbai. Show **name and city**.
    solution: |
      SELECT name, city FROM customers WHERE city <> 'Mumbai' OR city IS NULL;
    hints:
      - "Try just city <> 'Mumbai' first and count the rows. Who went missing?"
      - "NULL <> 'Mumbai' is unknown, not true, so WHERE drops those rows."
      - "WHERE city <> 'Mumbai' OR city IS NULL"
    explain: |
      `city <> 'Mumbai'` is **unknown** for a NULL city, and `WHERE` keeps only **true**. You must invite NULL rows back in explicitly with `OR city IS NULL`.
keyidea:
  - "**NULL means unknown / missing.** It isn't 0, it isn't `''`, and it isn't equal to anything, not even another NULL."
  - "Any comparison with NULL gives **unknown**, and WHERE keeps only **true**."
  - "Test for it with `IS NULL` / `IS NOT NULL`, never `= NULL`."
  - "`x <> 'value'` silently drops rows where x is NULL."
reasoning:
  - kind: bug
    prompt: |
      Marketing wants everyone **outside Mumbai**. This returns 172 customers, but the team knows a few non-Mumbai customers are missing. Why?
    sql: "SELECT id, name, city FROM customers WHERE city <> 'Mumbai';"
    rows: 172
    choices:
      - text: "Customers with an **unknown city (NULL)** are dropped, because `NULL <> 'Mumbai'` is unknown, not true."
        correct: true
        sql: "SELECT id, name, city FROM customers WHERE city <> 'Mumbai' OR city IS NULL;"
        rows: 180
        why: |
          Three-valued logic: comparing anything with NULL gives **unknown**, and WHERE keeps only true. The fix invites NULLs back explicitly.
      - text: "`<>` only works on numbers; text needs `!=`."
        why: "`<>` and `!=` are the same operator in Postgres and both work on text."
      - text: "Postgres returns a default maximum number of rows."
        why: "There's no default limit. A query returns every matching row unless you add LIMIT."
      - text: "WHERE runs after SELECT, so the city column isn't available yet."
        why: "The opposite: WHERE runs before SELECT, on full rows, so every column is available."
    takeaway: |
      Whenever a column can be NULL, ask *"what should happen to the unknown rows?"* `x <> value` silently drops them.
video:
  why:
    - show: "What do you write when you don't know?"
      say: "You're filling in a form for a friend, and it asks for her blood group. You don't know it. Would you write zero? Of course not. You'd leave it blank. That blank is what a database calls null."
    - show: "Not zero. Not empty. Unknown."
      say: "And that's the thing to really take in. Null isn't zero, and it isn't an empty text. It means, we don't know."
  how:
    - show: "Is unknown equal to unknown?"
      say: "So let me ask you something odd. I don't know your friend's city. I don't know mine either. Are they the same city? You can't say yes. You can't say no. You can only say, I don't know. And that's exactly how the database answers."
    - show: "That's why equals never finds a null"
      say: "Which is why asking for email equals null gives you nothing, every time, without a single complaint. You have to ask it differently. Email is null."
      code: |
        WHERE email IS NULL
    - show: "The rows that slip away"
      say: "And there's a quieter version. Ask for everyone who's not in Mumbai, and people with no city at all vanish too. The database can't promise they're not in Mumbai, so it leaves them out."
  recap:
    - show: "Always ask, can this be empty?"
      say: "So before you trust any filter, ask one question about the column. Can this be empty? If yes, decide what should happen to those people. Don't let the database decide for you."
---
## Why

8 ShopKart customers never told us their city; 11 have no email. The database can't store "nothing" as `0` or `''`: those are real values that mean something else (zero rupees, an empty string). It needs a marker for **"unknown"**. That marker is `NULL`.

## What

`NULL` = **"we don't know"**. That changes logic itself. Is an unknown city equal to `'Mumbai'`? Not true, not false: **unknown**.

So SQL uses **three-valued logic**: `TRUE`, `FALSE`, `UNKNOWN`.

| Expression | Result |
|---|---|
| `NULL = 'Mumbai'` | unknown |
| `NULL <> 'Mumbai'` | unknown |
| `NULL = NULL` | unknown (two unknowns aren't known to be equal) |
| `NULL IS NULL` | **true** |
| `5 + NULL` | NULL |

```viz
type: filter
condition: "city <> 'Mumbai'"
table:
  name: customers
  cols: [id, name, city]
  rows:
    - [1, Diya Verma, Delhi]
    - [2, Vivaan Iyer, Mumbai]
    - [23, Rohan Nair, null]
    - [4, Aditya Reddy, Pune]
results: [true, false, null, true]
```

`WHERE` keeps a row only when the condition is **TRUE**. Unknown is treated like false.

> **Mental model:** NULL is a sealed envelope. You can't say what's inside equals anything: you can only say "this envelope is sealed" (`IS NULL`).

## How

```sql
WHERE email IS NULL        -- missing
WHERE email IS NOT NULL    -- present
```

## Gotcha

Two silent traps:

1. `WHERE email = NULL` → always **0 rows**. No error.
2. `WHERE city <> 'Mumbai'` → silently **drops every row with a NULL city**. To keep them: `WHERE city <> 'Mumbai' OR city IS NULL`.

Whenever a column can be NULL, ask yourself: *"what should happen to the unknown rows?"*
