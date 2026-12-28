---
level: 4
title: "Schema design: normalisation (and when to break it)"
example: |
  -- An old export: every order line repeats the customer's and product's details.
  SELECT order_id, customer_email, customer_city, product_name, unit_price, quantity
  FROM legacy_order_export
  ORDER BY row_id
  LIMIT 10;
predict:
  question: "If a fact is copied into many rows, the copies can drift apart. How many different cities does the export record for this one customer?"
  sql: |
    SELECT DISTINCT customer_city
    FROM legacy_order_export
    WHERE customer_email = 'arjun.patel66@outlook.com';
  kind: rowcount
exercises:
  - prompt: |
      Data quality wants every customer whose **city disagrees across rows** of `legacy_order_export`. Columns: customer_email, number of distinct cities.
    solution: |
      SELECT customer_email, count(DISTINCT customer_city)
      FROM legacy_order_export
      GROUP BY customer_email
      HAVING count(DISTINCT customer_city) > 1;
    hints:
      - "One fact (a customer's city) should have exactly one value per customer."
      - "GROUP BY the customer and count distinct cities; keep groups with more than one."
      - "SELECT customer_email, count(DISTINCT customer_city) FROM legacy_order_export GROUP BY customer_email HAVING count(DISTINCT customer_city) > 1;"
    explain: |
      This is an **update anomaly**: someone edited the city in some rows and not others. In a normalised design the city lives in one row of `customers`, so it can't disagree with itself.
  - prompt: |
      Same check for products: which `product_name`s appear with **more than one unit_price** in the export? Columns: product_name, number of distinct prices.
    solution: |
      SELECT product_name, count(DISTINCT unit_price)
      FROM legacy_order_export
      GROUP BY product_name
      HAVING count(DISTINCT unit_price) > 1;
    hints:
      - "Same shape as the last exercise, on the product columns."
      - "GROUP BY product_name HAVING count(DISTINCT unit_price) > 1"
      - "SELECT product_name, count(DISTINCT unit_price) FROM legacy_order_export GROUP BY product_name HAVING count(DISTINCT unit_price) > 1;"
    explain: |
      Careful: a price **can** legitimately differ between orders (the price at the time of sale). That's why ShopKart's real `order_items` stores `unit_price` per line on purpose. Normalisation is about facts that should have **one** value, not every repeated-looking column.
  - prompt: |
      Start normalising. Create a table **`export_customers`** with columns **`email text PRIMARY KEY`** and **`name text NOT NULL`**, and fill it with **one row per customer email** from the export.
    solution: |
      CREATE TABLE export_customers (
        email text PRIMARY KEY,
        name  text NOT NULL
      );
      INSERT INTO export_customers (email, name)
      SELECT DISTINCT customer_email, customer_name FROM legacy_order_export;
    check: |
      SELECT (SELECT count(*) FROM export_customers),
             (SELECT count(DISTINCT customer_email) FROM legacy_order_export),
             grader.fails($$INSERT INTO export_customers SELECT email, 'dup' FROM export_customers LIMIT 1$$)
    hints:
      - "Two statements: CREATE TABLE, then INSERT … SELECT."
      - "SELECT DISTINCT customer_email, customer_name gives one row per customer (the names never drifted)."
      - "CREATE TABLE export_customers (email text PRIMARY KEY, name text NOT NULL); INSERT INTO export_customers (email, name) SELECT DISTINCT customer_email, customer_name FROM legacy_order_export;"
    explain: |
      The grader checks behaviour, not your SQL: the table has one row per email, and the primary key rejects a duplicate. Next steps of a full normalisation would be `export_products`, then an order-lines table that **references** both by key.
keyidea:
  - "**Normalise**: store each fact **once**, in the table it describes, and refer to it by key. Copies drift (update anomalies)."
  - "Rule of thumb: every non-key column should describe **the key, the whole key, and nothing but the key**."
  - "Values that are facts **at a point in time** (the price paid on an order) belong on the event, even if they look duplicated."
  - "**Denormalise on purpose** for read speed (a cached balance, a reporting table), and keep it in sync in the same transaction, or rebuild it."
reasoning:
  - kind: concept
    prompt: |
      `order_items` stores `unit_price` even though `products` already has `price`. Is that duplication a mistake?
    choices:
      - text: "Yes. Normalise it away and read the price from products."
        why: |
          Then every past order would change its revenue whenever a product's price changes. History would silently rewrite itself.
      - text: "No. `unit_price` is a fact about **the sale at that moment**; `products.price` is the **current** price. They're different facts."
        correct: true
        why: |
          Normalisation removes copies of the **same** fact. A price snapshot on an order line is a different fact, so it belongs on the event.
      - text: "It doesn't matter either way."
        why: "It decides whether historical revenue stays correct, so it matters a lot."
    takeaway: |
      Ask of each column: *one fact about this key, or a snapshot taken at the time of an event?* Snapshots belong on the event.
video:
  why:
    - show: "Which address is the real one?"
      say: "Before ShopKart had a proper database, it had one enormous sheet. Every line of every order had the customer's name, email and city copied onto it. Then a customer moved. Someone updated a few of the lines. So, where does she live now?"
    - show: "Copies always drift apart"
      say: "You can't tell. Nobody can. And it's not that someone was careless. If the same fact is written in fifty places, then one day, two of those places will disagree. It's only a matter of time."
  how:
    - show: "Write each fact once"
      say: "So the idea is almost too simple. Write every fact in exactly one place. A customer's city belongs to the customer, so it goes in the customers table. The order just points at her."
    - show: "Ask what the fact is about"
      say: "When you're not sure where something goes, ask: what is this a fact about? The city is about the customer. The order date is about the order. The quantity is about one item in one order. Each of those is a table."
    - show: "When a copy isn't a copy"
      say: "Now, here's a twist. The price inside an order looks like a copy of the product's price. It isn't. It's the price she paid, on that day. If the product gets more expensive tomorrow, her old bill mustn't change. So that one stays."
  recap:
    - show: "One fact, one home"
      say: "So before you design a table, say the facts out loud, one sentence each. If you're saying the same sentence twice, you've found the problem."
---
## Why

Before ShopKart had a database, it had this export: one row per order line, with the customer's email, name and city and the product's name and price copied into **every** row. Then someone fixed a customer's city in some rows. Now the data disagrees with itself, and no query can tell which copy is true. Good schema design makes this kind of bug **impossible** instead of merely unlikely.

## What

**Normalisation** = splitting data so each fact lives in exactly one place.

| Denormalised export | Normalised (ShopKart today) |
|---|---|
| city copied into every order line | `customers.city`, one row per customer |
| product name copied into every line | `products.name`, one row per product |
| change a city = update N rows (and miss some) | change a city = update 1 row |

```viz
type: steps
steps:
  - caption: "The export copies the customer's city into every order line."
    say: "In this old export, the city is copied onto every line."
    tables: [{name: legacy_order_export, cols: [order_id, customer_email, customer_city], rows: [[3, arjun@…, Kolkata], [6, arjun@…, Kolkata], [9, arjun@…, Kolkata]]}]
  - caption: "Someone fixes the city in one row only. Now the data contradicts itself: which city is true?"
    say: "Somebody fixes one of them. Just one. And now, which city is right? The data can't tell you."
    tables: [{name: legacy_order_export, cols: [order_id, customer_email, customer_city], rows: [[3, arjun@…, Kolkata], [6, arjun@…, Navi Mumbai], [9, arjun@…, Kolkata]], highlight: [1]}]
  - caption: "Normalised: the city lives in ONE row of customers; orders only point to the customer. It can't disagree with itself."
    say: "Here we've written the city down once, with the customer. The orders just point to it. Now there's nothing left to disagree."
    tables:
      - {name: customers, cols: [email, city], rows: [[arjun@…, Navi Mumbai]], highlight: [0]}
      - {name: orders, cols: [id, customer_email], rows: [[3, arjun@…], [6, arjun@…], [9, arjun@…]]}
```

Three classic anomalies of copied facts:

- **Update anomaly**: you change some copies and not others.
- **Insert anomaly**: you can't record a customer until they order.
- **Delete anomaly**: deleting their only order deletes the customer.

> **Mental model:** a normalised schema is a set of **nouns** (customers, products, orders), each with its own table, connected by keys. Events (an order line) point to nouns; they don't copy them.

**When to denormalise:** when reads are hot and joins are measurably too slow, or for reporting snapshots. Ledgerly's `account_balances` is deliberate denormalisation: a cached sum of the ledger, kept in sync inside the same transaction as every money movement.

## How

```sql
CREATE TABLE export_customers (
  email text PRIMARY KEY,   -- the key the other facts depend on
  name  text NOT NULL
);
INSERT INTO export_customers (email, name)
SELECT DISTINCT customer_email, customer_name FROM legacy_order_export;
```

## Gotcha

Over-normalising is a real mistake too. Splitting `unit_price` out of `order_items` "because it duplicates products.price" would be a bug: when the product's price changes, every **past** order would silently change its revenue. Ask of each column: *is this one fact about the key, or a snapshot taken at the time of the event?*
