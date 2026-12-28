---
level: 0
title: "Primary keys: how a row gets an identity"
example: |
  SELECT * FROM customers WHERE id = 5;
predict:
  question: "A product with `id = 1` already exists. Will this INSERT of another product with id 1 work?"
  sql: |
    INSERT INTO products (id, name, category, price, cost, stock)
    VALUES (1, 'Copy of Earbuds', 'Electronics', 2499, 1400, 10);
  kind: error
exercises:
  - prompt: |
      Support got a ticket from customer **#201**. Show that customer's full row.
    solution: |
      SELECT * FROM customers WHERE id = 201;
    hints:
      - "Start from the example and change one thing."
      - "The id goes after WHERE id = ."
      - "SELECT * FROM customers WHERE id = 201;"
    explain: |
      `WHERE id = 201` keeps only the row whose primary key is 201. Because `id` is the primary key, this can never return more than one row. Now compare it with customer 5 (the example): **same email**, different id. Same human, two accounts.
  - prompt: |
      A warehouse scanner reports a problem with product **#7**. Show that product's row.
    solution: |
      SELECT * FROM products WHERE id = 7;
    hints:
      - "Which table? products. Which id? 7."
      - "SELECT * FROM <table> WHERE id = <n>;"
      - "SELECT * FROM products WHERE id = 7;"
    explain: |
      A primary key lookup: the fastest, most precise question you can ask a database. The id stays stable even if the product is renamed or repriced.
keyidea:
  - A **primary key** uniquely identifies each row. The database guarantees it is **unique** and **never NULL**.
  - Names change and repeat; ids don't. That's why other tables point to `customers.id`, not to names.
  - "A key can be several columns: `order_items` is keyed by `(order_id, product_id)`."
  - A primary key guarantees unique **rows**, not unique **real-world things**. Duplicate people can still sneak in.
reasoning:
  - kind: tool
    prompt: |
      Which is the best **primary key** for a `customers` table?
    choices:
      - text: The customer's email
        why: |
          Emails change, some customers have none (NULL), and one person can sign up twice with different cases ('Asha@x.com' vs 'asha@x.com'). A key must never change and never be missing.
      - text: The customer's name
        why: Names repeat (two Asha Patels) and change. Not unique, not stable.
      - text: "A generated id (`serial` / identity) with no business meaning"
        correct: true
        why: |
          Unique, never NULL, never changes, and cheap to index and reference. Keep email as a separate column with its own UNIQUE rule if you need one.
      - text: The phone number
        why: People change numbers and share them. Same problems as email.
    takeaway: |
      A primary key must be **unique, never NULL and never change**. A meaningless generated id is usually the safest choice.
video:
  why:
    - show: "Which Aarav Sharma?"
      say: "A customer calls support. Look up Aarav Sharma, they say. Easy. Except there are three of them."
    - show: "Names repeat. Emails change."
      say: "Names repeat. People change their email. Products get renamed. If you identify a row by something that can change, or repeat, you'll eventually grab the wrong one."
    - show: "One row, exactly, forever"
      say: "So we need something that points at exactly one row, and never changes. That's a primary key."
  how:
    - show: "Look up by key"
      say: "With a key, the question becomes exact. Give me the customer whose id is five. There can only ever be one."
      code: SELECT * FROM customers WHERE id = 5;
    - show: "Meaningless is a feature"
      say: "Here's the counterintuitive part. The best key usually means nothing. A plain number the database hands out. Because it means nothing, there's never a reason to change it."
  recap:
    - show: "Unique, never empty, never changes"
      say: "A primary key is unique, never empty, and never changes."
    - show: "Other tables point to it"
      say: "And because it's stable, other tables can safely point to it. That's how tables connect, which is coming up next."
    - show: "Think of your roll number"
      say: "If you ever forget why this matters, think of your roll number. There might be three people with your name, but there's only one with your number."
---
## Why

ShopKart has several customers called *Aarav Sharma*. When one of them calls support, *"look up Aarav Sharma"* isn't good enough. Names repeat, people change emails, products get renamed. We need something that identifies **exactly one row, forever**.

## What

A **primary key** (PK) is a column (or a group of columns) that:

1. Is **unique**: no two rows share it.
2. Is **never NULL**: every row has one.
3. Is **enforced by the database**: invalid writes are rejected, not just discouraged.

In ShopKart, `customers.id`, `products.id` and `orders.id` are primary keys. `order_items` uses a **composite** key: `(order_id, product_id)`, since one product appears once per order.

> **Mental model:** a primary key is a row's **passport number**. Names can match; passport numbers can't.

Other tables *reference* keys: `orders.customer_id` holds a `customers.id`. Open **Schema** (top right): 🔑 marks primary keys, → marks references.


```viz
type: steps
steps:
  - caption: "Two customers with the same name. Which Asha placed order 101?"
    say: "Two customers, same name. So, which Asha placed this order?"
    tables: [{name: customers, cols: [id, name, city], rows: [[5, Asha Patel, Pune], [7, Asha Patel, Delhi], [9, Dev Rao, Mumbai]], highlight: [0, 1]}]
  - caption: "The primary key settles it: id is unique and never NULL, so each row has exactly one identity."
    say: "This is what the key is for. Every customer gets their own number, never blank and never repeated. Now there's no confusion."
    tables: [{name: customers, cols: [id, name, city], rows: [[5, Asha Patel, Pune], [7, Asha Patel, Delhi], [9, Dev Rao, Mumbai]], highlight: [1]}]
  - caption: "Other tables point at that key. orders.customer_id = 7 means the Delhi Asha, without copying her details."
    say: "And other tables can simply point to that number. The order says seven, and seven is the Asha in Delhi."
    tables:
      - {name: orders, cols: [id, customer_id], rows: [[101, 7], [102, 9]], highlight: [0]}
      - {name: customers, cols: [id, name, city], rows: [[5, Asha Patel, Pune], [7, Asha Patel, Delhi], [9, Dev Rao, Mumbai]], highlight: [1]}
```

## How

To fetch exactly one row by its key:

```sql
SELECT * FROM customers WHERE id = 5;
```

For now, read `WHERE id = 5` as *"only the row whose id is 5"*. `WHERE` gets its own lesson in Level 1.

## Gotcha

Run the example, then fetch customer **201**. Same email, same city: it's the **same person who signed up twice**. The primary key did its job perfectly (5 ≠ 201), yet the data has a duplicate *human*. Keys protect **row identity**, not **real-world identity**. Catching that needs extra rules (like a unique email): a Level 4 topic.
