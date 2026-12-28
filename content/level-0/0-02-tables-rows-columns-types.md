---
level: 0
title: Tables, rows, columns, and types
example: |
  SELECT * FROM order_items;
predict:
  question: "Both sides are **text** (they're in quotes). Is `'10'` less than `'9'`? Answer `true` or `false`."
  sql: |
    SELECT '10' < '9';
  kind: value
exercises:
  - prompt: |
      Use Postgres as a calculator. Ask it whether the **number** 10 is less than the **number** 9 (no quotes).
    solution: |
      SELECT 10 < 9;
    hints:
      - "You can SELECT an expression without any FROM."
      - "Numbers are written without quotes; the operator is <."
      - "SELECT 10 < 9;"
    explain: |
      `SELECT` doesn't need a table: it can evaluate any expression. As **numbers**, 10 < 9 is `false`. Compare with the Predict box above, where the same digits as **text** gave `true`. Same characters, different type, different answer.
  - prompt: |
      Finance wants to see the raw line items: **every row of `order_items`**. Look at the result and notice: there is no "total" column, and one order appears on several rows.
    solution: |
      SELECT * FROM order_items;
    hints:
      - "Same pattern as the previous lesson."
      - "SELECT * FROM <table>;"
      - "SELECT * FROM order_items;"
    explain: |
      Each row is **one product inside one order**. Order 3 with 4 different products = 4 rows. That's the "one row = one thing" rule: here the *thing* is an order line, not an order.
keyidea:
  - A **table** holds one kind of thing (customers, orders). A **row** is one of those things. A **column** is one attribute of it.
  - Every column has a **type** (integer, numeric, text, date, timestamptz, boolean). The type is a promise about every value in that column.
  - "Types decide behaviour: `'10' < '9'` is true as text, `10 < 9` is false as numbers."
  - "`SELECT` works without a table: `SELECT 2 + 2;` is a calculator."
reasoning:
  - kind: bug
    prompt: |
      A sheet stores prices as **text**. Sorting puts ₹1000 before ₹999, and `'1000' < '999'` is true. Why?
    sql: "SELECT '1000' < '999' AS as_text, 1000 < 999 AS as_numbers;"
    choices:
      - text: "Text compares **character by character** like a dictionary: '1' comes before '9', so '1000' sorts first."
        correct: true
        why: |
          Types decide behaviour. As text, the first character decides; as numbers, the value does. Store prices in a numeric column and the problem disappears.
      - text: Postgres has a bug with large numbers.
        why: It's documented, intended behaviour for text.
      - text: The comparison ignores the last digit.
        why: "Every character is compared; the first difference ('1' vs '9') decides."
    takeaway: |
      Pick the column type for what the value **is**: numbers as numeric, dates as date. Wrong types fail silently.
video:
  why:
    - show: "2499, ₹2,499, 2499.00, TBD"
      say: "Look at this price column from an old spreadsheet. Twenty four ninety nine, written four different ways, and one that just says TBD. Now try to add them up. You can't."
    - show: "Rules belong to the column"
      say: "The fix is not to be more careful. The fix is to make the column itself refuse bad values. That's what a type does."
  how:
    - show: "A table has a shape"
      say: "A table is a fixed shape. Columns say what kind of value is allowed. Rows are the actual facts, one per line."
      code: SELECT * FROM order_items;
    - show: "Types change behaviour"
      say: "And types aren't just labels. As text, one thousand sorts before nine ninety nine, because it starts with a one. As a number, it doesn't. Same characters, different meaning."
      code: "SELECT '1000' < '999', 1000 < 999;"
  recap:
    - show: "Every column has one type"
      say: "Every column has a type, and the database checks it on every single write."
    - show: "Pick the type for what the value is"
      say: "Numbers as numbers, dates as dates, money as numeric. Get this right, and a whole class of bugs never happens."
    - show: "Look around you"
      say: "For practice, look at any list near you. A bill, an attendance sheet, a bus timetable. What would the columns be, and what type is each one?"
---
## Why

In ShopKart's old spreadsheet, the price column contained `2499`, `₹2,499`, `2499.00` and `TBD`. Try to SUM that. A database prevents this by giving every column a **type**, checked on every write.

## What

| Word | Meaning | ShopKart example |
|---|---|---|
| **Table** | one kind of thing (a noun) | `products` |
| **Row** | one instance of that thing | the *Wireless Earbuds* product |
| **Column** | one attribute, same type for every row | `price numeric(10,2)` |

Common Postgres types you'll see here:

- `integer`: whole numbers (ids, stock, quantity)
- `numeric(10,2)`: exact decimals; use for **money** (never floats for money)
- `text`: any string
- `date`: a calendar day: `2024-03-15`
- `timestamptz`: an exact moment in time, with time zone
- `boolean`: `true` / `false`

> **Mental model:** a column's type is a **promise**. The database refuses any value that would break it, so every query can trust it.


```viz
type: steps
steps:
  - caption: "A table holds one kind of thing. This one holds products."
    say: "A table holds one kind of thing, and only one kind. This one holds products."
    tables: [{name: products, cols: ["id (integer)", "name (text)", "price (numeric)"], rows: [[1, Wireless Earbuds, 2499], [7, Cotton T-Shirt, 499], [16, Yoga Mat, 799]]}]
  - caption: "A row is one thing: one product."
    say: "Go across, and you've got one row. That's one single product, and everything we know about it."
    tables: [{name: products, cols: ["id (integer)", "name (text)", "price (numeric)"], rows: [[1, Wireless Earbuds, 2499], [7, Cotton T-Shirt, 499], [16, Yoga Mat, 799]], highlight: [1]}]
  - caption: "Every value in a column has the column's type. Types decide behaviour: as numbers 9 < 10, but as text '10' sorts before '9'."
    say: "Go down, and you've got one column. Every value in it is the same kind of thing, and the database makes sure it stays that way."
    tables:
      - {name: "sorted as numbers", cols: [value], rows: [[9], [10], [100]]}
      - {name: "sorted as text", cols: [value], rows: [["'10'"], ["'100'"], ["'9'"]], highlight: [0, 1, 2]}
```

## How

Each row of `order_items` is *one product within one order*:

```sql
SELECT * FROM order_items;
```

And `SELECT` can work with no table at all: it's a calculator:

```sql
SELECT 2 + 2;
SELECT 'Shop' || 'Kart';   -- || glues text together
```

## Gotcha

Text compares **character by character**, like a dictionary: `'10'` vs `'9'` → compare `'1'` with `'9'` → `'1'` comes first, so `'10' < '9'` is **true**. If someone stores numbers as text, sorting and comparisons break *silently*, no error, just wrong answers. That's why picking the right type matters.
