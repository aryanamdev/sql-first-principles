-- "ShopKart": an Indian online store, all of 2024. Deterministic (setseed) and deliberately messy:
-- NULL emails/cities, inconsistent city casing + stray spaces, a duplicate customer, duplicate payments.
SET TimeZone = 'UTC';

CREATE TABLE customers (
  id          serial PRIMARY KEY,
  name        text NOT NULL,
  email       text,
  city        text,
  signup_date date NOT NULL
);

CREATE TABLE products (
  id       serial PRIMARY KEY,
  name     text NOT NULL,
  category text,
  price    numeric(10,2) NOT NULL,
  cost     numeric(10,2) NOT NULL,
  stock    integer NOT NULL
);

CREATE TABLE orders (
  id          serial PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers(id),
  ordered_at  timestamptz NOT NULL,
  status      text NOT NULL,
  coupon_code text
);

CREATE TABLE order_items (
  order_id   integer NOT NULL REFERENCES orders(id),
  product_id integer NOT NULL REFERENCES products(id),
  quantity   integer NOT NULL,
  unit_price numeric(10,2) NOT NULL,
  PRIMARY KEY (order_id, product_id)
);

CREATE TABLE payments (
  id       serial PRIMARY KEY,
  order_id integer NOT NULL REFERENCES orders(id),
  method   text NOT NULL,
  amount   numeric(10,2) NOT NULL,
  paid_at  timestamptz NOT NULL
);

CREATE TABLE returns (
  id          serial PRIMARY KEY,
  order_id    integer NOT NULL REFERENCES orders(id),
  product_id  integer NOT NULL REFERENCES products(id),
  reason      text,
  returned_at timestamptz NOT NULL
);

INSERT INTO products (name, category, price, cost, stock) VALUES
  ('Wireless Earbuds',        'Electronics', 2499.00, 1400.00, 120),
  ('Smartwatch',              'Electronics', 5999.00, 3900.00,  45),
  ('USB-C Charger 65W',       'Electronics', 1299.00,  610.00, 300),
  ('Bluetooth Speaker',       'Electronics', 3499.00, 2100.00,   0),
  ('Laptop Stand',            'Electronics', 1899.00,  700.00,  80),
  ('Mechanical Keyboard',     'Electronics', 4599.00, 2800.00,  25),
  ('Cotton T-Shirt',          'Fashion',      499.00,  180.00, 500),
  ('Denim Jacket',            'Fashion',     2999.00, 1300.00,  60),
  ('Running Shoes',           'Fashion',     3999.00, 2200.00,  70),
  ('Leather Wallet',          'Fashion',      899.00,  300.00, 150),
  ('Sunglasses',              'Fashion',     1499.00,  420.00,   0),
  ('Steel Water Bottle',      'Home',         599.00,  210.00, 400),
  ('Non-stick Pan',           'Home',        1199.00,  560.00,  90),
  ('Pressure Cooker 5L',      'Home',        2299.00, 1350.00,  40),
  ('Bedsheet Set',            'Home',        1599.00,  650.00, 110),
  ('Table Lamp',              'Home',         999.00,  430.00,  65),
  ('Yoga Mat',                'Sports',       799.00,  290.00, 200),
  ('Cricket Bat',             'Sports',      3299.00, 1900.00,  30),
  ('Badminton Racket',        'Sports',      1799.00,  900.00,  55),
  ('Dumbbell Pair 5kg',       'Sports',      1999.00, 1200.00,   0),
  ('Notebook Pack (5)',       'Books & Stationery', 349.00, 120.00, 800),
  ('Fountain Pen',            'Books & Stationery', 649.00, 240.00, 140),
  ('SQL for Humans (Book)',   'Books & Stationery', 599.00, 260.00,  90),
  ('Mystery Box',             NULL,           999.00,  500.00,  15);

-- 200 customers, generated deterministically from name lists.
INSERT INTO customers (name, email, city, signup_date)
SELECT fn || ' ' || ln,
       lower(fn) || '.' || lower(ln) || g || '@' || (ARRAY['gmail.com','yahoo.com','outlook.com','proton.me'])[1 + g % 4],
       (ARRAY['Mumbai','Delhi','Bangalore','Pune','Hyderabad','Chennai','Kolkata','Jaipur'])[1 + (g * 7) % 8],
       date '2023-01-01' + (g * 37 % 700)
FROM generate_series(1, 200) g
CROSS JOIN LATERAL (SELECT
  (ARRAY['Aarav','Diya','Vivaan','Ananya','Aditya','Isha','Arjun','Saanvi','Kabir','Meera',
         'Rohan','Priya','Ishaan','Kavya','Reyansh','Nisha','Vihaan','Tara','Dev','Zoya'])[1 + g % 20] AS fn,
  (ARRAY['Sharma','Verma','Iyer','Patel','Reddy','Nair','Gupta','Khan','Das','Mehta',
         'Singh','Joshi','Kapoor','Bose','Menon'])[1 + (g * 3) % 15] AS ln) n;

-- Real data is messy.
UPDATE customers SET email = NULL            WHERE id % 17 = 0;
UPDATE customers SET city  = NULL            WHERE id % 23 = 0;
UPDATE customers SET city  = lower(city)     WHERE id % 11 = 0 AND city IS NOT NULL;
UPDATE customers SET city  = upper(city) || ' ' WHERE id % 13 = 0 AND city IS NOT NULL;
-- Same person signed up twice (same email, different id).
INSERT INTO customers (name, email, city, signup_date)
SELECT lower(name), email, city, signup_date + 200 FROM customers WHERE id = 5;

SELECT setseed(0.42);

INSERT INTO orders (customer_id, ordered_at, status, coupon_code)
SELECT 1 + floor(random() * 200)::int,
       date_trunc('second', timestamptz '2024-01-01 00:00:00+00' + random() * interval '366 days'),
       (ARRAY['delivered','delivered','delivered','delivered','delivered','shipped','cancelled','pending','returned'])[1 + floor(random() * 9)::int],
       CASE WHEN random() < 0.2 THEN (ARRAY['WELCOME10','DIWALI20','FREESHIP'])[1 + floor(random() * 3)::int] END
FROM generate_series(1, 1500);

INSERT INTO order_items (order_id, product_id, quantity, unit_price)
SELECT o.id, p.id, 1 + floor(random() * 3)::int, p.price
FROM orders o
CROSS JOIN LATERAL (SELECT id, price FROM products WHERE o.id > 0 ORDER BY random() LIMIT 1 + (o.id % 4)) p;

INSERT INTO payments (order_id, method, amount, paid_at)
SELECT o.id,
       (ARRAY['upi','upi','upi','card','card','cod','netbanking'])[1 + floor(random() * 7)::int],
       t.total,
       o.ordered_at + interval '3 minutes'
FROM orders o
JOIN (SELECT order_id, sum(quantity * unit_price) AS total FROM order_items GROUP BY order_id) t ON t.order_id = o.id
WHERE o.status NOT IN ('pending', 'cancelled')
ORDER BY o.id;

-- A payment gateway glitch charged some orders twice.
INSERT INTO payments (order_id, method, amount, paid_at)
SELECT order_id, method, amount, paid_at + interval '1 second' FROM payments WHERE order_id % 97 = 0;

INSERT INTO returns (order_id, product_id, reason, returned_at)
SELECT o.id, i.product_id,
       (ARRAY['damaged','wrong size','not as described','changed mind', NULL])[1 + floor(random() * 5)::int],
       o.ordered_at + (3 + floor(random() * 10)::int) * interval '1 day'
FROM orders o
JOIN LATERAL (SELECT product_id FROM order_items WHERE order_id = o.id ORDER BY product_id LIMIT 1) i ON true
WHERE o.status = 'returned';

SELECT setseed(0); -- leave random() predictable for learners too

-- Hierarchies (for recursive CTEs): who reports to whom, and the category tree.
CREATE TABLE employees (
  id         integer PRIMARY KEY,
  name       text NOT NULL,
  title      text NOT NULL,
  manager_id integer REFERENCES employees(id)
);
INSERT INTO employees VALUES
  (1,  'Kiran Rao',      'CEO',                      NULL),
  (2,  'Asha Menon',     'CTO',                      1),
  (3,  'Farhan Ali',     'Head of Operations',       1),
  (4,  'Leela Iyer',     'Head of Marketing',        1),
  (5,  'Sameer Joshi',   'Engineering Manager',      2),
  (6,  'Pooja Nair',     'Data Lead',                2),
  (7,  'Rahul Bose',     'Backend Engineer',         5),
  (8,  'Sneha Kapoor',   'Frontend Engineer',        5),
  (9,  'Vikram Das',     'Backend Engineer',         5),
  (10, 'Neha Gupta',     'Data Analyst',             6),
  (11, 'Arjun Mehta',    'Data Analyst',             6),
  (12, 'Divya Reddy',    'Warehouse Manager',        3),
  (13, 'Manoj Singh',    'Picker',                   12),
  (14, 'Ritu Sharma',    'Picker',                   12),
  (15, 'Imran Khan',     'Customer Support Lead',    3),
  (16, 'Anita Verma',    'Support Agent',            15),
  (17, 'Tarun Patel',    'Growth Marketer',          4),
  (18, 'Kavya Menon',    'Content Writer',           17),
  (19, 'Nikhil Joshi',   'Intern',                   10);

CREATE TABLE categories (
  id        integer PRIMARY KEY,
  name      text NOT NULL,
  parent_id integer REFERENCES categories(id)
);
INSERT INTO categories VALUES
  (1,  'All products',        NULL),
  (2,  'Electronics',         1),
  (3,  'Fashion',             1),
  (4,  'Home',                1),
  (5,  'Sports',              1),
  (6,  'Books & Stationery',  1),
  (7,  'Audio',               2),
  (8,  'Wearables',           2),
  (9,  'Computer Accessories',2),
  (10, 'Headphones',          7),
  (11, 'Speakers',            7),
  (12, 'True Wireless',       10),
  (13, 'Clothing',            3),
  (14, 'Accessories',         3),
  (15, 'Footwear',            3),
  (16, 'Kitchen',             4),
  (17, 'Bedroom',             4),
  (18, 'Cookware',            16),
  (19, 'Fitness',             5),
  (20, 'Cricket',             5);

-- An old spreadsheet export someone imported "temporarily" (Level 4: normalisation).
-- One row per order line, with customer and product facts copied into every row, and drifting apart.
CREATE TABLE legacy_order_export (
  row_id         serial PRIMARY KEY,
  order_id       integer,
  ordered_on     date,
  customer_email text,
  customer_name  text,
  customer_city  text,
  product_name   text,
  category       text,
  unit_price     numeric(10,2),
  quantity       integer
);
INSERT INTO legacy_order_export (order_id, ordered_on, customer_email, customer_name, customer_city, product_name, category, unit_price, quantity)
SELECT o.id, o.ordered_at::date, c.email, c.name, c.city, p.name, p.category, i.unit_price, i.quantity
FROM order_items i
JOIN orders o ON o.id = i.order_id
JOIN customers c ON c.id = o.customer_id
JOIN products p ON p.id = i.product_id
WHERE o.ordered_at < '2024-04-01' AND c.email IS NOT NULL
ORDER BY o.id, p.id;
-- Update anomalies: someone fixed a few facts in some rows but not in others.
UPDATE legacy_order_export SET customer_city = 'Navi Mumbai'
WHERE customer_email IN (SELECT email FROM customers WHERE id IN (3, 14, 27, 41, 58, 66, 92)) AND order_id % 3 = 0;
UPDATE legacy_order_export SET product_name = 'Wireless Earbuds Pro' WHERE product_name = 'Wireless Earbuds' AND order_id > 200;
UPDATE legacy_order_export SET unit_price = 5499.00 WHERE product_name = 'Smartwatch' AND order_id % 5 = 0;
