---
level: 2
title: "COALESCE and NULLIF: taming NULLs"
example: |
  SELECT name,
         coalesce(email, '(no email)') AS email,
         coalesce(city, 'Unknown')     AS city
  FROM customers
  WHERE email IS NULL OR city IS NULL;
predict:
  question: "COALESCE returns its first non-NULL argument. What does this return?"
  sql: |
    SELECT coalesce(NULL, NULL, 'third', 'fourth');
  kind: value
exercises:
  - prompt: |
      Support wants a returns breakdown **per reason**, but a blank reason should read `not given`. Columns: reason, count.
    solution: |
      SELECT coalesce(reason, 'not given'), count(*)
      FROM returns
      GROUP BY coalesce(reason, 'not given');
    hints:
      - "Grouping on reason works, but the NULL bucket shows as NULL."
      - "Replace NULL with a label using coalesce, and group by that same expression."
      - "SELECT coalesce(reason, 'not given'), count(*) FROM returns GROUP BY coalesce(reason, 'not given');"
    explain: |
      `coalesce(reason, 'not given')` turns NULL into a readable label. Grouping by the same expression makes it a proper bucket.
  - prompt: |
      Finance wants **every product** with its **total revenue** from order_items (quantity × unit_price). Products that never sold must show **0**, not NULL. Columns: product name, revenue.
    solution: |
      SELECT p.name, coalesce(sum(i.quantity * i.unit_price), 0)
      FROM products p
      LEFT JOIN order_items i ON i.product_id = p.id
      GROUP BY p.id, p.name;
    hints:
      - "LEFT JOIN keeps unsold products; their sum would be NULL."
      - "Wrap the aggregate: coalesce(sum(…), 0)."
      - "SELECT p.name, coalesce(sum(i.quantity * i.unit_price), 0) FROM products p LEFT JOIN order_items i ON i.product_id = p.id GROUP BY p.id, p.name;"
    explain: |
      `sum` over zero non-NULL values is NULL, not 0. `coalesce(sum(…), 0)` fixes the display. (Every ShopKart product happens to have sold, but the query must still be right for tomorrow's new product.)
  - prompt: |
      Inventory wants, per product, **units sold ÷ units in stock** (rounded to 2 decimals) to spot fast movers. Some products have **0 stock**; they must show **NULL** instead of crashing. Columns: product name, ratio.
    solution: |
      SELECT p.name, round(sum(i.quantity)::numeric / nullif(p.stock, 0), 2)
      FROM products p
      JOIN order_items i ON i.product_id = p.id
      GROUP BY p.id, p.name, p.stock;
    hints:
      - "Dividing by 0 raises an error and kills the whole query."
      - "nullif(stock, 0) turns 0 into NULL, and anything divided by NULL is NULL."
      - "round(sum(i.quantity)::numeric / nullif(p.stock, 0), 2)"
    explain: |
      `nullif(a, b)` returns NULL when a = b, else a. So `x / nullif(stock, 0)` is `x / stock` normally and NULL for out-of-stock products. `::numeric` avoids integer division (7 / 2 = 3 for integers).
keyidea:
  - "`coalesce(a, b, c)` returns the **first non-NULL** argument. Use it for defaults: `coalesce(city, 'Unknown')`."
  - "`coalesce(sum(x), 0)` turns the NULL from \"no matching rows\" into 0 after a LEFT JOIN."
  - "`nullif(a, b)` returns NULL when a = b. Classic use: `x / nullif(y, 0)` avoids division-by-zero errors."
  - "Integer ÷ integer truncates in Postgres: cast one side with `::numeric`."
reasoning:
  - kind: tool
    prompt: |
      Conversion rate = orders ÷ visits, per day. Some days had **0 visits** and the report crashes with *division by zero*. Best fix?
    choices:
      - text: "`orders / nullif(visits, 0)`"
        correct: true
        sql: SELECT 5 / nullif(0, 0) AS rate;
        why: |
          nullif turns 0 into NULL, and anything divided by NULL is NULL: the day stays in the report with an honest "no rate", and nothing crashes.
      - text: "`WHERE visits > 0`"
        why: Avoids the crash by **removing those days** from the report, hiding the fact that they happened.
      - text: "`coalesce(orders / visits, 0)`"
        sql: SELECT coalesce(5 / 0, 0);
        fails: true
        why: The division still runs and still crashes; coalesce never gets a chance.
      - text: Replace 0 visits with 1.
        why: Invents traffic and reports a fake rate.
    takeaway: |
      Guard divisions with **nullif(divisor, 0)**: no crash, no invented numbers, no lost rows.
video:
  why:
    - show: "Is that zero, or did something break?"
      say: "Your report goes to finance, and one product shows revenue: null. And you get a message straight away. Is that zero? Is it missing? Did it break? One little blank, and nobody trusts the page any more."
  how:
    - show: "The first thing that isn't blank"
      say: "So we use coalesce. A funny word for a simple idea. Give it a list, and it hands back the first thing that isn't null. Try the revenue. If there isn't any, use zero."
      code: |
        coalesce(revenue, 0)
    - show: "And its opposite"
      say: "It has a little cousin, null if, which goes the other way. It turns a certain value into null. Why would you want that? Because dividing by zero crashes your whole report, but dividing by null just gives null. One bad row, instead of no report."
      code: |
        sold / nullif(stock, 0)
    - show: "Unknown is not zero"
      say: "But please think before you fill in blanks. A driver nobody has rated yet doesn't have a rating of zero. If you turn those blanks into zeros and take an average, you've just punished every new driver."
  recap:
    - show: "What does the blank mean?"
      say: "So ask what the blank is telling you. No sales? Zero is honest. Never measured? Then leave it alone, and say so."
---
## Why

Reports full of `NULL` confuse people: is it zero, missing, or a bug? Finance wants products that never sold to show **0 revenue**; support wants a blank reason to say **"not given"**. And one product with 0 stock crashes the whole inventory report with *division by zero*. Two tiny functions fix all of this.

## What

**COALESCE** means "the first one that isn't NULL":

| Expression | Result |
|---|---|
| `coalesce('Pune', 'Unknown')` | Pune |
| `coalesce(NULL, 'Unknown')` | Unknown |
| `coalesce(NULL, NULL, 0)` | 0 |

**NULLIF** is the reverse: "turn this specific value **into** NULL":

| Expression | Result |
|---|---|
| `nullif(5, 0)` | 5 |
| `nullif(0, 0)` | NULL |
| `10 / nullif(0, 0)` | NULL (no error) |


```viz
type: steps
steps:
  - caption: "Some returns have no reason recorded: NULL."
    say: "Some people returned a product and never told us why. So there's a null."
    tables: [{name: returns, cols: [id, reason], rows: [[1, damaged], [2, null], [3, wrong size], [4, null]], highlight: [1, 3]}]
  - caption: "coalesce(reason, 'not given') swaps each NULL for a readable label; real values pass through untouched."
    say: "Coalesce steps in only where there's a gap. Everything else goes through untouched."
    tables: [{name: result, cols: [id, "coalesce(reason, 'not given')"], rows: [[1, damaged], [2, not given], [3, wrong size], [4, not given]], highlight: [1, 3]}]
  - caption: "nullif does the reverse: nullif(stock, 0) turns 0 into NULL, so dividing by it gives NULL instead of an error."
    say: "And null if goes the other way. It turns the zero into a null, so the division gives us a blank instead of a crash."
    tables: [{name: products, cols: [name, sold, stock, "sold / nullif(stock, 0)"], rows: [[Yoga Mat, 400, 200, 2], [Sunglasses, 310, 0, null]], highlight: [1]}]
```

## How

```sql
SELECT p.name,
       coalesce(sum(i.quantity), 0)                  AS units,
       sum(i.quantity)::numeric / nullif(p.stock, 0) AS sell_through
FROM products p
LEFT JOIN order_items i ON i.product_id = p.id
GROUP BY p.id, p.name, p.stock;
```

## Gotcha

`coalesce` changes **meaning**, not just display. `avg(coalesce(rating, 0))` treats "not rated" as "rated zero" and drags the average down. Before filling a NULL, ask: *is unknown really the same as zero here?*
