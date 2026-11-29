-- "ZipRide": a ride-hailing app in Bangalore, Mumbai and Delhi, 1 Jan – 30 Jun 2024. Deterministic and messy:
-- rider cities typed many ways, NULL phones, trips with no driver, drivers who never got a trip,
-- a zone nobody rode in, and an app bug that saved some ratings twice.
SET TimeZone = 'UTC';

CREATE TABLE surge_zones (
  id         serial PRIMARY KEY,
  city       text NOT NULL,
  zone       text NOT NULL,
  multiplier numeric(3,2) NOT NULL
);

CREATE TABLE riders (
  id           serial PRIMARY KEY,
  name         text NOT NULL,
  phone        text,
  city         text,
  signed_up_at timestamptz NOT NULL
);

CREATE TABLE drivers (
  id        serial PRIMARY KEY,
  name      text NOT NULL,
  city      text NOT NULL,
  vehicle   text NOT NULL,      -- bike | auto | mini | sedan
  joined_on date NOT NULL,
  active    boolean NOT NULL
);

CREATE TABLE trips (
  id           serial PRIMARY KEY,
  rider_id     integer NOT NULL REFERENCES riders(id),
  driver_id    integer REFERENCES drivers(id),  -- NULL when no driver accepted
  zone_id      integer NOT NULL REFERENCES surge_zones(id),
  requested_at timestamptz NOT NULL,
  completed_at timestamptz,                     -- NULL unless completed
  status       text NOT NULL,                   -- completed | cancelled_by_rider | cancelled_by_driver | no_driver
  distance_km  numeric(5,1) NOT NULL,           -- planned distance
  fare         numeric(8,2)                     -- NULL unless completed
);

CREATE TABLE ratings (
  id       serial PRIMARY KEY,
  trip_id  integer NOT NULL REFERENCES trips(id),
  stars    integer NOT NULL CHECK (stars BETWEEN 1 AND 5),
  comment  text,
  rated_at timestamptz NOT NULL
);

INSERT INTO surge_zones (city, zone, multiplier) VALUES
  ('Bangalore', 'Koramangala',      1.50),
  ('Bangalore', 'Whitefield',       1.20),
  ('Bangalore', 'Indiranagar',      1.40),
  ('Bangalore', 'Electronic City',  1.00),
  ('Mumbai',    'Andheri',          1.30),
  ('Mumbai',    'Bandra',           1.60),
  ('Mumbai',    'Powai',            1.10),
  ('Mumbai',    'Lower Parel',      1.50),
  ('Delhi',     'Connaught Place',  1.40),
  ('Delhi',     'Saket',            1.20),
  ('Delhi',     'Dwarka',           1.00),
  ('Delhi',     'Hauz Khas',        1.30),
  ('Hyderabad', 'HITEC City',       1.30); -- launching soon: no drivers, no trips yet

INSERT INTO drivers (name, city, vehicle, joined_on, active)
SELECT fn || ' ' || ln,
       (ARRAY['Bangalore','Mumbai','Delhi'])[1 + g % 3],
       (ARRAY['bike','auto','mini','sedan','auto','mini'])[1 + (g * 5) % 6],
       date '2022-06-01' + (g * 23 % 600),
       g % 19 <> 0
FROM generate_series(1, 60) g
CROSS JOIN LATERAL (SELECT
  (ARRAY['Ravi','Suresh','Ramesh','Mahesh','Ganesh','Raju','Anil','Sunil','Deepak','Vinod','Ajay','Sanjay'])[1 + g % 12] AS fn,
  (ARRAY['Kumar','Yadav','Shetty','Gowda','Pawar','Shinde','Chauhan','Rawat','Pillai','Naik'])[1 + (g * 7) % 10] AS ln) n;
-- Drivers 56–60 were onboarded in late June and haven't had a trip yet.
UPDATE drivers SET joined_on = date '2024-06-25' + (id - 56) WHERE id >= 56;

INSERT INTO riders (name, phone, city, signed_up_at)
SELECT fn || ' ' || ln,
       CASE WHEN g % 29 = 0 THEN NULL ELSE '+91 9' || lpad((g * 7919 % 1000000000)::text, 9, '0') END,
       (ARRAY['Bangalore','bengaluru','Bengaluru ','Mumbai','mumbai','Bombay','Delhi','New Delhi','delhi'])[1 + g % 9],
       timestamptz '2023-01-01 00:00:00+00' + (g * 1777 % 540) * interval '1 day' + (g * 37 % 1440) * interval '1 minute'
FROM generate_series(1, 300) g
CROSS JOIN LATERAL (SELECT
  (ARRAY['Aisha','Rahul','Neha','Karan','Sana','Varun','Pooja','Aman','Riya','Nikhil','Simran','Yash','Tanvi','Harsh'])[1 + g % 14] AS fn,
  (ARRAY['Agarwal','Bhat','Chopra','Desai','Fernandes','Ghosh','Hegde','Jain','Kulkarni','Malhotra','Rao'])[1 + (g * 5) % 11] AS ln) n;
UPDATE riders SET city = NULL WHERE id % 31 = 0;

SELECT setseed(0.17);

-- 4,000 trip requests. Zones and drivers are always in the same city.
INSERT INTO trips (rider_id, driver_id, zone_id, requested_at, status, distance_km)
SELECT 1 + floor(random() * 300)::int,
       d.id,
       z.id,
       date_trunc('second', timestamptz '2024-01-01 00:00:00+00' + random() * interval '182 days'),
       s.status,
       round((1.5 + random() * 22)::numeric, 1)
FROM generate_series(1, 4000) g
CROSS JOIN LATERAL (SELECT id, city FROM surge_zones WHERE id <= 12 AND g > 0 ORDER BY random() LIMIT 1) z
CROSS JOIN LATERAL (SELECT (ARRAY['completed','completed','completed','completed','completed','completed','completed','completed',
                                  'cancelled_by_rider','cancelled_by_rider','cancelled_by_driver','no_driver'])[1 + floor(random() * 12)::int] AS status
                    WHERE g > 0) s
LEFT JOIN LATERAL (SELECT id FROM drivers WHERE city = z.city AND id <= 55 AND s.status <> 'no_driver' AND g > 0 ORDER BY random() LIMIT 1) d ON true;

UPDATE trips t
SET completed_at = date_trunc('second', t.requested_at + (8 + t.distance_km * 3 + (t.id % 7)) * interval '1 minute'),
    fare = round((40 + t.distance_km * 14)
                 * z.multiplier
                 * CASE d.vehicle WHEN 'bike' THEN 0.6 WHEN 'auto' THEN 0.8 WHEN 'mini' THEN 1.0 ELSE 1.4 END, 2)
FROM surge_zones z, drivers d
WHERE z.id = t.zone_id AND d.id = t.driver_id AND t.status = 'completed';

-- Riders rate ~70% of completed trips. Drivers whose id is a multiple of 7 are noticeably worse.
INSERT INTO ratings (trip_id, stars, comment, rated_at)
SELECT t.id,
       CASE WHEN t.driver_id % 7 = 0 THEN 1 + floor(random() * 4)::int ELSE 3 + floor(random() * 3)::int END,
       CASE WHEN random() < 0.15 THEN (ARRAY['Great ride','Rude driver','Car was dirty','Smooth and quick','Took a long route','AC not working'])[1 + floor(random() * 6)::int] END,
       t.completed_at + (5 + floor(random() * 600)::int) * interval '1 minute'
FROM trips t
WHERE t.status = 'completed' AND random() < 0.7
ORDER BY t.id;

-- App bug: some ratings were saved twice, a few seconds apart.
INSERT INTO ratings (trip_id, stars, comment, rated_at)
SELECT trip_id, stars, comment, rated_at + interval '4 seconds' FROM ratings WHERE trip_id % 41 = 0;

SELECT setseed(0);
