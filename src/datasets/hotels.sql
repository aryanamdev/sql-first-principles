-- "Stayloop": hotel bookings in five Indian cities, stays from 1 Jan to 30 Jun 2024. The company in a data-analyst job simulation.
-- Deterministic, with stories planted on purpose:
--   * Udaipur's new hotel opened on 16 May: count its rooms from that day, or the city looks half empty
--   * big Bengaluru hotels have the most bookings, small Goa hotels are the fullest
--   * flexible rates cancel far more often than non-refundable ones, and from April most bookings are flexible:
--     the overall cancellation rate jumps although neither kind of booking changed
--   * agents bring the biggest bookings by price, and keep the biggest commission
--   * a 25% discount ran at the Goa hotels from 1 April; Kochi's similar beach hotels had none
--   * hill hotels raised prices in summer: a higher average rate, and emptier rooms
SET TimeZone = 'UTC';
SELECT setseed(0.42);

CREATE TABLE hotels (
  id        integer PRIMARY KEY,
  name      text NOT NULL,
  city      text NOT NULL,
  kind      text NOT NULL,        -- business | beach | hill | heritage
  rooms     integer NOT NULL,     -- rooms that can be sold each night
  opened_on date NOT NULL
);

CREATE TABLE channels (
  name           text PRIMARY KEY,  -- app | website | agent
  commission_pct numeric(4,1) NOT NULL  -- share of the room price we pay the channel, on completed stays only
);

CREATE TABLE promotions (
  hotel_id     integer NOT NULL REFERENCES hotels(id),
  discount_pct integer NOT NULL,
  starts_on    date NOT NULL,     -- first check-in date with the discount
  PRIMARY KEY (hotel_id, starts_on)
);

CREATE TABLE bookings (
  id         serial PRIMARY KEY,
  hotel_id   integer NOT NULL REFERENCES hotels(id),
  channel    text NOT NULL REFERENCES channels(name),
  booked_on  date NOT NULL,
  check_in   date NOT NULL,
  nights     integer NOT NULL,     -- one room for this many nights
  rate       numeric(8,2) NOT NULL, -- rupees per night, after any discount
  flexible   boolean NOT NULL,     -- true: free cancellation; false: non-refundable, cheaper
  status     text NOT NULL         -- stayed | cancelled | no_show
);

INSERT INTO hotels VALUES
  (1, 'Stayloop Indiranagar', 'Bengaluru', 'business', 40, '2019-03-01'),
  (2, 'Stayloop Whitefield',  'Bengaluru', 'business', 44, '2020-08-15'),
  (3, 'Stayloop Koramangala', 'Bengaluru', 'business', 36, '2021-01-10'),
  (4, 'Stayloop Anjuna',      'Goa',       'beach',    18, '2019-11-01'),
  (5, 'Stayloop Palolem',     'Goa',       'beach',    16, '2022-10-05'),
  (6, 'Stayloop Fort Kochi',  'Kochi',     'beach',    18, '2020-12-01'),
  (7, 'Stayloop Cherai',      'Kochi',     'beach',    16, '2021-09-20'),
  (8, 'Stayloop Mall Road',   'Shimla',    'hill',     20, '2018-04-12'),
  (9, 'Stayloop Kufri',       'Shimla',    'hill',     16, '2021-05-01'),
  (10, 'Stayloop Lake Pichola', 'Udaipur', 'heritage', 20, '2019-09-01'),
  (11, 'Stayloop Fateh Sagar',  'Udaipur', 'heritage', 30, '2024-05-16');

INSERT INTO channels VALUES ('app', 3.0), ('website', 0.0), ('agent', 22.0);
INSERT INTO promotions VALUES (4, 25, '2024-04-01'), (5, 25, '2024-04-01');

WITH days AS (
  SELECT h.*, d::date AS day, extract(month FROM d)::int AS mon, extract(isodow FROM d)::int AS dow
  FROM hotels h CROSS JOIN generate_series(date '2024-01-01', date '2024-06-30', interval '1 day') d
  WHERE d::date >= h.opened_on
), demand AS MATERIALIZED (
  SELECT *, CASE kind
      WHEN 'business' THEN CASE WHEN dow IN (5, 6, 7) THEN 0.40 ELSE 0.66 END
      WHEN 'beach'    THEN (CASE WHEN mon <= 3 THEN 0.70 ELSE 0.60 END) * (CASE WHEN dow IN (5, 6) THEN 1.12 ELSE 0.96 END)
                           * (CASE WHEN city = 'Goa' AND mon >= 4 THEN 1.21 ELSE 1 END)
      WHEN 'hill'     THEN CASE mon WHEN 1 THEN 0.74 WHEN 2 THEN 0.72 WHEN 3 THEN 0.70 WHEN 4 THEN 0.60 WHEN 5 THEN 0.55 ELSE 0.52 END
      ELSE CASE WHEN mon <= 3 THEN 0.68 ELSE 0.52 END
    END AS target
  FROM days ORDER BY id, day
), raw AS MATERIALIZED (
  SELECT d.id AS hotel_id, d.kind, d.city, d.day, d.mon, d.dow,
         random() AS r_channel, random() AS r_nights, random() AS r_rate, random() AS r_flex, random() AS r_status, random() AS r_lead
  FROM demand d
  CROSS JOIN LATERAL generate_series(1, greatest(0, round(d.rooms * d.target / 1.9 / (CASE WHEN d.mon >= 4 THEN 0.76 ELSE 0.85 END) + (random() - 0.5) * 2)::int)) n
), shaped AS MATERIALIZED (
  SELECT *,
         CASE WHEN r_channel < 0.42 THEN 'app' WHEN r_channel < 0.72 THEN 'website' ELSE 'agent' END AS channel,
         CASE WHEN r_nights < 0.42 THEN 1 WHEN r_nights < 0.76 THEN 2 WHEN r_nights < 0.93 THEN 3 ELSE 4 END AS nights,
         r_flex < (CASE WHEN mon >= 4 THEN 0.72 ELSE 0.35 END) AS flexible,
         (r_lead * r_lead * 45)::int AS lead
  FROM raw
)
INSERT INTO bookings (hotel_id, channel, booked_on, check_in, nights, rate, flexible, status)
SELECT hotel_id, channel, day - lead, day, nights,
       round((CASE kind WHEN 'business' THEN 4200 WHEN 'beach' THEN 5600 WHEN 'heritage' THEN 6400
                        ELSE CASE mon WHEN 1 THEN 4400 WHEN 2 THEN 4400 WHEN 3 THEN 4600 WHEN 4 THEN 5200 WHEN 5 THEN 5600 ELSE 5700 END END
         * (CASE WHEN dow IN (5, 6) AND kind <> 'business' THEN 1.15 ELSE 1 END)
         * (CASE channel WHEN 'agent' THEN 1.10 ELSE 1 END)
         * (CASE WHEN flexible THEN 1.04 ELSE 0.96 END)
         * (0.92 + r_rate * 0.16)
         * (CASE WHEN city = 'Goa' AND mon >= 4 THEN 0.75 ELSE 1 END))::numeric, 2),
       flexible,
       CASE WHEN r_status < (CASE WHEN flexible THEN 0.30 ELSE 0.05 END) THEN 'cancelled'
            WHEN r_status < (CASE WHEN flexible THEN 0.32 ELSE 0.08 END) THEN 'no_show'
            ELSE 'stayed' END
FROM shaped ORDER BY day - lead, day, hotel_id, r_rate;

-- No night may have more stays than rooms: turn the latest bookings of an overfull night into cancellations.
DO $$
DECLARE changed integer;
BEGIN
  LOOP
    UPDATE bookings SET status = 'cancelled' WHERE id IN (
      SELECT DISTINCT ON (x.hotel_id, x.night) x.id
      FROM (SELECT b.id, b.hotel_id, b.check_in + g AS night, count(*) OVER (PARTITION BY b.hotel_id, b.check_in + g) AS n
            FROM bookings b CROSS JOIN LATERAL generate_series(0, b.nights - 1) g WHERE b.status = 'stayed') x
      JOIN hotels h ON h.id = x.hotel_id
      WHERE x.n > h.rooms ORDER BY x.hotel_id, x.night, x.id DESC);
    GET DIAGNOSTICS changed = ROW_COUNT;
    EXIT WHEN changed = 0;
  END LOOP;
END $$;

CREATE INDEX ON bookings (check_in);
ANALYZE;
