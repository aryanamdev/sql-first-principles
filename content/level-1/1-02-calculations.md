---
level: 1
title: Calculating new columns
example: |
  SELECT name, price, cost, price - cost AS margin
  FROM products;
predict:
  question: "Wireless Earbuds sell for 2499.00 and cost ShopKart 1400.00. What does this return?"
  sql: |
    SELECT price - cost FROM products WHERE name = 'Wireless Earbuds';
  kind: value
exercises:
  - prompt: |
      Finance wants each product's **name** and **margin** (price minus cost).
    solution: |
      SELECT name, price - cost FROM products;
    hints:
      - "A SELECT column can be a formula using other columns."
      - "The formula is price - cost."
      - "SELECT name, price - cost AS margin FROM products;"
    explain: |
      `price - cost` is computed **for each row**, using that row's values, like dragging a spreadsheet formula down a column.
  - prompt: |
      The warehouse wants to know how much money is sitting on the shelves: each product's **name** and **stock value** (`price * stock`).
    solution: |
      SELECT name, price * stock FROM products;
    hints:
      - "Multiplication is *."
      - "SELECT name, <formula> FROM products;"
      - "SELECT name, price * stock AS stock_value FROM products;"
    explain: |
      Out-of-stock products show `0.00`: anything times 0 is 0.
  - prompt: |
      Finance now wants **name** and **margin as a percentage of price**: (price − cost) ÷ price × 100. Don't round yet.
    solution: |
      SELECT name, (price - cost) / price * 100 FROM products;
    hints:
      - "Order of operations matters: * and / happen before + and -."
      - "Put the subtraction in parentheses so it happens first."
      - "SELECT name, (price - cost) / price * 100 AS margin_pct FROM products;"
    explain: |
      Without parentheses, `price - cost / price * 100` means `price - ((cost / price) * 100)`, which is a nonsense number. Parentheses force the subtraction first.
keyidea:
  - The `SELECT` list can hold **expressions**, computed fresh for every row.
  - Operators are `+ - * /`, plus `||` to join text.
  - "Normal maths precedence: `* /` before `+ -`. Use parentheses to be explicit."
  - "Computed columns aren't stored: derive values when you ask, so they can never go stale."
reasoning:
  - kind: bug
    prompt: |
      4 of 24 products are out of stock. This "percentage out of stock" says **0**. Why?
    sql: SELECT 4 / 24 * 100 AS pct;
    choices:
      - text: "Integer ÷ integer throws away the remainder: `4 / 24` is 0, and 0 × 100 is 0."
        correct: true
        sql: SELECT round(100.0 * 4 / 24, 1) AS pct;
        why: |
          Make one side a decimal **before** dividing (`100.0 * 4 / 24`, or `::numeric`). The order matters: `4 / 24 * 100.0` is still 0.
      - text: Postgres rounds percentages down by default.
        why: There's no percentage type; it's plain integer division.
      - text: "You must use `round()` to see decimals."
        why: round can't recover a remainder that integer division already threw away.
    takeaway: |
      Dividing integers? Multiply by **100.0** (or cast) first, or the remainder is gone.
video:
  why:
    - show: "Where's the margin column?"
      say: "Finance asks you, what's our margin on each product? You open the products table, and there's a price, and there's a cost, but no margin. Did somebody forget it?"
    - show: "Store facts, compute the rest"
      say: "No, and here's why. If margin were stored, then every time a price changed, somebody would have to remember to change the margin too. And one busy Friday, they'd forget. Now your own table disagrees with itself. So we store the facts, and work out the rest when we need it."
  how:
    - show: "Do the maths in select"
      say: "You can write arithmetic right there in your select. Price minus cost, give it a name, done. The database does it for every row."
      code: |
        SELECT name, price - cost AS margin FROM products;
    - show: "Mind the brackets"
      say: "Now, the classic slip. Multiplication and division happen before plus and minus, same as in school. So if you want the margin as a percentage, put brackets around price minus cost. Without them, the query still runs, and still gives you a number. It's just the wrong number."
  recap:
    - show: "A wrong number looks just like a right one"
      say: "That's the scary part of this work. Nothing turns red. So whenever you write a formula, pick one row, do it on your phone's calculator, and check that they agree."
---
## Why

Finance asks: *"What's our margin on each product?"* There's no `margin` column, and there shouldn't be. If you stored it, then every time someone changed a price they'd have to remember to update the margin too. One day they'd forget, and the data would contradict itself.

The fix: store the **facts** (price, cost) and **compute** what you need when you ask.

## What

Anything you can write in a `SELECT` list is an **expression**: a column, a constant, or a formula. Postgres evaluates it **once per row**, using that row's values.

> **Mental model:** a spreadsheet formula column. You write `=B2-C2` once and it applies to every row.

Operators: `+`, `-`, `*`, `/`, and `||` to glue text together (`name || ' (' || category || ')'`).


```viz
type: steps
steps:
  - caption: "Each product has a price and a cost."
    say: "Each product comes with a price and a cost. That's all we've stored."
    tables: [{name: products, cols: [name, price, cost], rows: [[Wireless Earbuds, 2499, 1400], [Cotton T-Shirt, 499, 180], [Sunglasses, 1499, 420]]}]
  - caption: "price - cost AS margin is worked out for each row, using that row's own values, like dragging a spreadsheet formula down."
    say: "And now each row works out its own margin, from its own two numbers. If you've ever dragged a formula down a spreadsheet, this is exactly that."
    tables: [{name: result, cols: [name, price, cost, margin], rows: [[Wireless Earbuds, 2499, 1400, 1099], [Cotton T-Shirt, 499, 180, 319], [Sunglasses, 1499, 420, 1079]], highlight: [0, 1, 2]}]
```

## How

```sql
SELECT name, price, cost, price - cost AS margin FROM products;
```

Give computed columns an alias (`AS margin`), or the header is a meaningless `?column?`.

## Gotcha

**Precedence.** `*` and `/` bind tighter than `+` and `-`:

```sql
price - cost / price * 100     -- means: price - ((cost / price) * 100)
(price - cost) / price * 100   -- what you actually meant
```

Both run without error; one is just wrong. When in doubt, add parentheses: they're free.
