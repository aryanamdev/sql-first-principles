-- "Fetchly": a 10-minute grocery delivery startup in Bangalore, Mumbai and Delhi NCR, 1 Jan – 31 Mar 2024.
-- This is the company the learner joins in the analyst simulation. Deterministic, and messy like real work:
-- customer cities typed many ways, a new dark store (Goregaon) opened in March with brand-new riders,
-- heavy rain in Mumbai on the evening of 12 March, a rider-app sync bug that left some delivered orders
-- without a delivered_at, refunds sometimes split across several rows, and all timestamps stored in UTC
-- while the business thinks in India time (Asia/Kolkata).
SET TimeZone = 'UTC';

CREATE TABLE dark_stores (
  id        serial PRIMARY KEY,
  city      text NOT NULL,
  area      text NOT NULL,
  opened_on date NOT NULL
);

CREATE TABLE riders (
  id         serial PRIMARY KEY,
  store_id   integer NOT NULL REFERENCES dark_stores(id),
  name       text NOT NULL,
  joined_on  date NOT NULL,
  employment text NOT NULL        -- fulltime | gig
);

CREATE TABLE customers (
  id           serial PRIMARY KEY,
  name         text NOT NULL,
  city         text,              -- typed by the customer at signup
  signed_up_at timestamptz NOT NULL
);

CREATE TABLE products (
  id       serial PRIMARY KEY,
  name     text NOT NULL,
  category text NOT NULL,
  mrp      numeric(8,2) NOT NULL, -- price shown to customers
  cost     numeric(8,2) NOT NULL  -- what Fetchly pays the supplier
);

CREATE TABLE orders (
  id            serial PRIMARY KEY,
  customer_id   integer NOT NULL REFERENCES customers(id),
  store_id      integer NOT NULL REFERENCES dark_stores(id),
  placed_at     timestamptz NOT NULL,   -- stored in UTC
  promised_mins integer NOT NULL,       -- delivery promise shown in the app
  status        text NOT NULL,          -- delivered | cancelled
  coupon_code   text,
  item_total    numeric(10,2) NOT NULL DEFAULT 0,
  delivery_fee  numeric(6,2) NOT NULL
);

CREATE TABLE order_items (
  order_id   integer NOT NULL REFERENCES orders(id),
  product_id integer NOT NULL REFERENCES products(id),
  quantity   integer NOT NULL,
  unit_price numeric(8,2) NOT NULL,
  PRIMARY KEY (order_id, product_id)
);

CREATE TABLE deliveries (
  order_id     integer PRIMARY KEY REFERENCES orders(id),
  rider_id     integer NOT NULL REFERENCES riders(id),
  picked_at    timestamptz NOT NULL,
  delivered_at timestamptz,             -- NULL: rider app never synced the drop-off
  distance_km  numeric(4,1) NOT NULL
);

CREATE TABLE refunds (
  id         serial PRIMARY KEY,
  order_id   integer NOT NULL REFERENCES orders(id),
  amount     numeric(8,2) NOT NULL,
  reason     text NOT NULL,             -- late | missing_item | damaged | quality
  created_at timestamptz NOT NULL
);

INSERT INTO dark_stores (city, area, opened_on) VALUES
  ('Bangalore', 'Koramangala',  '2023-03-01'),
  ('Bangalore', 'HSR Layout',   '2023-05-15'),
  ('Bangalore', 'Indiranagar',  '2023-08-01'),
  ('Mumbai',    'Andheri West', '2023-04-10'),
  ('Mumbai',    'Bandra',       '2023-06-01'),
  ('Mumbai',    'Powai',        '2023-09-20'),
  ('Mumbai',    'Goregaon',     '2024-03-01'),  -- new this quarter
  ('Delhi NCR', 'Saket',        '2023-07-01'),
  ('Delhi NCR', 'Gurugram 29',  '2023-10-05');

-- 13 riders per older store, 10 for Goregaon (all joined the week it opened).
INSERT INTO riders (store_id, name, joined_on, employment)
SELECT s.id,
       (ARRAY['Imran','Sachin','Manoj','Arjun','Faizal','Vikas','Rohit','Salim','Dinesh','Prakash','Ashok','Javed','Santosh'])[1 + (g + s.id) % 13]
         || ' ' || (ARRAY['K','M','S','P','R','D','T','N'])[1 + (g * 3 + s.id) % 8] || '.',
       CASE WHEN s.area = 'Goregaon' THEN date '2024-02-26' + g % 5 ELSE s.opened_on + (g * 11 % 200) END,
       CASE WHEN g % 3 = 0 THEN 'fulltime' ELSE 'gig' END
FROM dark_stores s
CROSS JOIN generate_series(1, 13) g
WHERE s.area <> 'Goregaon' OR g <= 10
ORDER BY s.id, g;

INSERT INTO customers (name, city, signed_up_at)
SELECT fn || ' ' || ln,
       (ARRAY['Bangalore','bengaluru','Bengaluru ','BLR','Mumbai','mumbai','Bombay','Mumbai ','Delhi','New Delhi','Gurgaon','gurugram'])[1 + g % 12],
       timestamptz '2023-04-01 00:00:00+00' + (g * 2711 % 360) * interval '1 day' + (g * 53 % 1440) * interval '1 minute'
FROM generate_series(1, 1600) g
CROSS JOIN LATERAL (SELECT
  (ARRAY['Ananya','Rohan','Ishita','Kabir','Meera','Arnav','Diya','Vihaan','Kavya','Aditya','Sneha','Reyansh','Tara','Dev','Nisha','Omkar'])[1 + g % 16] AS fn,
  (ARRAY['Iyer','Shah','Reddy','Banerjee','Menon','Kapoor','Patil','Saxena','Dutta','Nair','Mehta','Bose'])[1 + (g * 7) % 12] AS ln) n;
UPDATE customers SET city = NULL WHERE id % 37 = 0;
-- 220 customers signed up in February 2024 (the FIRST50 campaign month).
UPDATE customers SET signed_up_at = timestamptz '2024-02-01 04:00:00+00' + (id % 28) * interval '1 day' + (id * 17 % 600) * interval '1 minute'
WHERE id % 7 = 3 AND id <= 1540;

INSERT INTO products (name, category, mrp, cost) VALUES
  ('Bananas (6)', 'Fruits & Veg', 48, 30), ('Tomatoes 1kg', 'Fruits & Veg', 42, 26), ('Onions 1kg', 'Fruits & Veg', 38, 24),
  ('Potatoes 1kg', 'Fruits & Veg', 35, 21), ('Coriander bunch', 'Fruits & Veg', 15, 6), ('Apples 4pc', 'Fruits & Veg', 140, 98),
  ('Toned Milk 500ml', 'Dairy', 28, 24), ('Curd 400g', 'Dairy', 45, 34), ('Paneer 200g', 'Dairy', 90, 66),
  ('Butter 100g', 'Dairy', 58, 47), ('Cheese Slices', 'Dairy', 125, 92), ('Eggs (12)', 'Dairy', 96, 74),
  ('Potato Chips', 'Snacks', 20, 13), ('Namkeen 200g', 'Snacks', 55, 36), ('Chocolate Bar', 'Snacks', 80, 52),
  ('Biscuits Pack', 'Snacks', 30, 20), ('Instant Noodles (4)', 'Snacks', 56, 40), ('Peanut Butter', 'Snacks', 199, 130),
  ('Cola 750ml', 'Beverages', 40, 26), ('Orange Juice 1L', 'Beverages', 120, 84), ('Green Tea (25)', 'Beverages', 160, 98),
  ('Coffee 100g', 'Beverages', 240, 165), ('Coconut Water', 'Beverages', 50, 33), ('Energy Drink', 'Beverages', 110, 72),
  ('Bread', 'Bakery', 45, 31), ('Pav (6)', 'Bakery', 30, 19), ('Croissant (2)', 'Bakery', 120, 70),
  ('Toothpaste', 'Personal Care', 95, 64), ('Shampoo 180ml', 'Personal Care', 180, 118), ('Soap (3)', 'Personal Care', 110, 72),
  ('Sanitary Pads', 'Personal Care', 220, 150), ('Dish Wash Liquid', 'Household', 99, 66), ('Detergent 1kg', 'Household', 210, 150),
  ('Garbage Bags', 'Household', 85, 50), ('Floor Cleaner', 'Household', 170, 112), ('Atta 5kg', 'Staples', 260, 215),
  ('Rice 1kg', 'Staples', 95, 74), ('Toor Dal 1kg', 'Staples', 165, 136), ('Sunflower Oil 1L', 'Staples', 155, 128), ('Sugar 1kg', 'Staples', 48, 41);

SELECT setseed(0.42);

-- ~7,000 orders, mostly in the evening rush (India time), from a store in the customer's city.
-- Goregaon only takes orders from 1 March, and quickly becomes busy.
INSERT INTO orders (customer_id, store_id, placed_at, promised_mins, status, coupon_code, delivery_fee)
SELECT c.id, st.id, t.placed_at, 10, 'delivered', NULL,
       CASE WHEN random() < 0.35 THEN 25 ELSE 0 END
FROM generate_series(1, 7000) g
CROSS JOIN LATERAL (SELECT date_trunc('second',
                      timestamptz '2024-01-01 00:00:00+00' + floor(random() * 91) * interval '1 day'
                      + ((CASE WHEN random() < 0.55 THEN 17 + random() * 5 ELSE 7 + random() * 16 END) - 5.5) * interval '1 hour') AS placed_at
                    WHERE g > 0) t
CROSS JOIN LATERAL (SELECT id, CASE WHEN city IS NULL THEN 'Bangalore'
                                    WHEN lower(trim(city)) IN ('bangalore','bengaluru','blr') THEN 'Bangalore'
                                    WHEN lower(trim(city)) IN ('mumbai','bombay') THEN 'Mumbai' ELSE 'Delhi NCR' END AS city
                    FROM customers WHERE signed_up_at < t.placed_at AND g > 0 ORDER BY random() LIMIT 1) c
CROSS JOIN LATERAL (SELECT id FROM dark_stores
                    WHERE city = c.city AND (area <> 'Goregaon' OR t.placed_at >= '2024-03-01') AND g > 0
                    ORDER BY CASE WHEN area = 'Goregaon' THEN random() * 0.5 ELSE random() END LIMIT 1) st
WHERE t.placed_at >= '2024-01-01' AND t.placed_at < '2024-04-01';

-- Items: 1–6 lines per order, priced at MRP.
INSERT INTO order_items (order_id, product_id, quantity, unit_price)
SELECT o.id, p.id, 1 + floor(random() * 3)::int, p.mrp
FROM orders o
CROSS JOIN LATERAL (SELECT id, mrp FROM products WHERE o.id > 0 ORDER BY random() LIMIT 1 + (o.id * 7 % 6)) p;
UPDATE orders o SET item_total = s.total
FROM (SELECT order_id, sum(quantity * unit_price) AS total FROM order_items GROUP BY order_id) s
WHERE s.order_id = o.id;

-- FIRST50 (₹50 off the first order) for customers who signed up in February, and SAVE20 now and then.
UPDATE orders o SET coupon_code = 'FIRST50'
FROM (SELECT DISTINCT ON (customer_id) id FROM orders ORDER BY customer_id, placed_at) f, customers c
WHERE o.id = f.id AND c.id = o.customer_id AND c.signed_up_at >= '2024-02-01' AND c.signed_up_at < '2024-03-01';
UPDATE orders SET coupon_code = 'SAVE20' WHERE coupon_code IS NULL AND id % 23 = 0;

-- Cancellations: ~6% normally; heavy rain in Mumbai on 12 March, 16:00–22:00 IST, cancels a third of orders there.
UPDATE orders o SET status = 'cancelled'
FROM dark_stores s
WHERE s.id = o.store_id
  AND ((s.city = 'Mumbai' AND (o.placed_at AT TIME ZONE 'Asia/Kolkata') >= '2024-03-12 16:00'
                          AND (o.placed_at AT TIME ZONE 'Asia/Kolkata') <  '2024-03-12 22:00' AND o.id % 3 <> 0)
       OR o.id % 17 = 0);

-- Deliveries for delivered orders. Minutes to deliver depend on the store, distance, rush hour and rider experience.
-- Goregaon's brand-new riders and longer routes make it slow; the rain makes Mumbai slow that evening.
INSERT INTO deliveries (order_id, rider_id, picked_at, delivered_at, distance_km)
SELECT o.id, r.id,
       o.placed_at + (90 + floor(random() * 120)::int) * interval '1 second',
       o.placed_at + round((60 * (
           3.2 + d.km * 1.3 + random() * 3.5
           + CASE WHEN extract(hour FROM o.placed_at AT TIME ZONE 'Asia/Kolkata') BETWEEN 18 AND 21 THEN 1.5 ELSE 0 END
           + CASE WHEN s.area = 'Goregaon' THEN 3 ELSE 0 END
           + CASE WHEN s.city = 'Bangalore' AND o.placed_at >= '2024-03-01' THEN -0.7 ELSE 0 END
           + CASE WHEN s.city = 'Mumbai' AND (o.placed_at AT TIME ZONE 'Asia/Kolkata')::date = '2024-03-12'
                       AND extract(hour FROM o.placed_at AT TIME ZONE 'Asia/Kolkata') >= 16 THEN 7 ELSE 0 END
         ))::numeric) * interval '1 second',
       d.km
FROM orders o
JOIN dark_stores s ON s.id = o.store_id
CROSS JOIN LATERAL (SELECT round((0.4 + random() * 2.6 + CASE WHEN s.area = 'Goregaon' THEN 0.8 ELSE 0 END)::numeric, 1) AS km WHERE o.id > 0) d
CROSS JOIN LATERAL (SELECT id FROM riders WHERE store_id = o.store_id AND o.id > 0 ORDER BY random() LIMIT 1) r
WHERE o.status = 'delivered'
ORDER BY o.id;

-- Rider-app sync bug: about 1 in 60 drop-offs were never recorded.
UPDATE deliveries SET delivered_at = NULL WHERE order_id % 61 = 0;

-- Refunds: late orders sometimes get ₹30 back; some orders get a missing-item refund, and a few of those
-- also get a second "damaged" refund for another item (two rows for one order).
INSERT INTO refunds (order_id, amount, reason, created_at)
SELECT d.order_id, 30, 'late', d.delivered_at + interval '20 minutes'
FROM deliveries d JOIN orders o ON o.id = d.order_id
WHERE d.delivered_at > o.placed_at + o.promised_mins * interval '1 minute' AND d.order_id % 4 = 0;

INSERT INTO refunds (order_id, amount, reason, created_at)
SELECT o.id, round(o.item_total * 0.15, 2), CASE WHEN o.id % 3 = 0 THEN 'quality' ELSE 'missing_item' END, o.placed_at + interval '3 hours'
FROM orders o WHERE o.status = 'delivered' AND o.id % 29 = 0;

INSERT INTO refunds (order_id, amount, reason, created_at)
SELECT o.id, round(o.item_total * 0.10, 2), 'damaged', o.placed_at + interval '5 hours'
FROM orders o WHERE o.status = 'delivered' AND o.id % 29 = 0 AND o.id % 2 = 0;

SELECT setseed(0);
