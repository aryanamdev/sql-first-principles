---
level: 1
title: Combining conditions with AND, OR, NOT
example: |
  SELECT name, category, price
  FROM products
  WHERE category = 'Electronics' AND price < 2000;
predict:
  question: "There are 4 Sports products, and exactly 1 Home product priced over 2000. Remember: **AND binds tighter than OR**. How many rows?"
  sql: |
    SELECT name FROM products
    WHERE category = 'Sports' OR category = 'Home' AND price > 2000;
  kind: rowcount
exercises:
  - prompt: |
      A Diwali gift guide needs **Fashion** products priced **under 1000**: show **name and price**.
    solution: |
      SELECT name, price FROM products WHERE category = 'Fashion' AND price < 1000;
    hints:
      - "Both conditions must be true. Which word joins them?"
      - "WHERE <condition 1> AND <condition 2>"
      - "SELECT name, price FROM products WHERE category = 'Fashion' AND price < 1000;"
    explain: |
      `AND` keeps a row only if **both** sides are true.
  - prompt: |
      The fitness-and-home campaign wants products that are **Sports or Home**, and priced **over 1500**. Show **name**.
    solution: |
      SELECT name FROM products WHERE (category = 'Sports' OR category = 'Home') AND price > 1500;
    hints:
      - "The price rule must apply to both categories."
      - "Without parentheses, AND is evaluated before OR."
      - "WHERE (category = 'Sports' OR category = 'Home') AND price > 1500"
    explain: |
      The parentheses make the price rule apply to **both** categories. Without them you get every Sports product (any price) plus the expensive Home ones, exactly the trap from the Predict box.
  - prompt: |
      Marketing wants to know how the DIWALI20 coupon did: list the **id** of orders that are **delivered** and used coupon **DIWALI20**.
    solution: |
      SELECT id FROM orders WHERE status = 'delivered' AND coupon_code = 'DIWALI20';
    hints:
      - "Two conditions, both required."
      - "The coupon column is coupon_code."
      - "SELECT id FROM orders WHERE status = 'delivered' AND coupon_code = 'DIWALI20';"
    explain: |
      Two exact matches joined by `AND`.
keyidea:
  - "`AND`: both must be true. `OR`: at least one. `NOT`: flips true and false."
  - "**AND is evaluated before OR**, like × before +."
  - "`a OR b AND c` means `a OR (b AND c)`. Write the parentheses you mean."
  - "Read your WHERE aloud with the parentheses: if it sounds wrong, it is."
reasoning:
  - kind: bug
    prompt: |
      Request: *"Sports or Home products over ₹1000."* This returns a cheap Sports product too. Why?
    sql: SELECT name, category, price FROM products WHERE category = 'Sports' OR category = 'Home' AND price > 1000;
    rows: 7
    choices:
      - text: "**AND binds tighter than OR**, so this reads as `Sports OR (Home AND price > 1000)`: every Sports product passes, at any price."
        correct: true
        sql: SELECT name, category, price FROM products WHERE (category = 'Sports' OR category = 'Home') AND price > 1000;
        rows: 6
        why: Parentheses make the price rule apply to both categories.
      - text: OR is evaluated before AND.
        why: The opposite; that's exactly the trap.
      - text: The price column contains text.
        why: price is numeric; the comparison works, it just applies to the wrong rows.
    takeaway: |
      Mixing AND and OR? **Always add parentheses**, and read the condition aloud.
video:
  why:
    - show: "Real questions have more than one rule"
      say: "Nobody asks, show me electronics. They ask, show me electronics, under two thousand rupees, that are in stock. That's three rules at once, and you have to say how they combine."
    - show: "And narrows, or widens"
      say: "It's simpler than it sounds. And makes things stricter, so you get fewer rows. Or makes things looser, so you get more. If you add an and, and your count goes up, something's off."
  how:
    - show: "And goes first"
      say: "Here's where people get burned. If you mix and with or, the database does the and first. Always. So sports, or home and expensive, really means: all of sports, plus only the expensive home things. Probably not what you had in your head."
    - show: "Brackets say what you mean"
      say: "So use brackets. Always, when you mix the two. Not because the computer needs them, but because the next person reading it does. And that person is usually you, in three weeks."
      code: |
        WHERE (category = 'Sports' OR category = 'Home')
          AND price > 2000
  recap:
    - show: "Read it out loud"
      say: "Try this trick. Read your condition out loud, slowly, brackets and all. If it doesn't sound like what your manager asked for, it isn't."
---
## Why

Real questions have more than one rule: *"Electronics **and** under ₹2,000"*, *"pending **or** shipped"*. One condition isn't enough.

## What

| Operator | True when… |
|---|---|
| `a AND b` | both are true |
| `a OR b` | at least one is true |
| `NOT a` | a is false |

**Precedence:** `NOT` first, then `AND`, then `OR`. It's the same idea as `×` before `+` in maths.

> **Mental model:** `AND` **narrows** (every extra condition removes rows). `OR` **widens** (every extra condition adds rows).


```viz
type: filter
condition: "(category = 'Sports' OR category = 'Home') AND price > 1000"
table:
  name: products
  cols: [name, category, price]
  rows: [[Yoga Mat, Sports, 799], [Cricket Bat, Sports, 3299], [Pressure Cooker, Home, 2299], [Table Lamp, Home, 999], [Smartwatch, Electronics, 5999]]
results: [false, true, true, false, false]
```

## How

```sql
WHERE category = 'Electronics' AND price < 2000          -- narrow
WHERE status = 'pending' OR status = 'shipped'           -- widen
WHERE NOT (status = 'delivered')                         -- flip
WHERE (category = 'Sports' OR category = 'Home') AND price > 1500
```

## Gotcha

```sql
WHERE category = 'Sports' OR category = 'Home' AND price > 2000
```

reads like *"Sports or Home, over 2000"*. Postgres actually runs:

```sql
WHERE category = 'Sports' OR (category = 'Home' AND price > 2000)
```

so you get **every** Sports product, cheap ones included. There's no error, just a wrong report. Whenever you mix `AND` and `OR`, add parentheses.
