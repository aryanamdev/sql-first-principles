-- Two weeks of API traffic for a shopping app, 1–14 March 2024 (UTC). One row per HTTP request.
-- Realistic shape: busy daytime (India hours), quiet nights, a maintenance window with NO traffic
-- (10 March 01:00–04:00), and an incident on 8 March 14:00–15:30 when /api/checkout fell over.
-- Messy: some endpoints logged with a trailing slash or upper case, anonymous requests have NULL user_id.
SET TimeZone = 'UTC';

CREATE TABLE requests (
  id         serial PRIMARY KEY,
  ts         timestamptz NOT NULL,
  method     text NOT NULL,
  endpoint   text NOT NULL,
  status     integer NOT NULL,     -- HTTP status code
  latency_ms integer NOT NULL,
  user_id    integer,              -- NULL = not logged in
  region     text NOT NULL
);

CREATE TABLE errors (
  id         serial PRIMARY KEY,
  request_id integer NOT NULL REFERENCES requests(id),
  error_type text NOT NULL,
  message    text,
  ts         timestamptz NOT NULL
);

SELECT setseed(0.73);

-- Arrival times: more requests during 03:00–17:00 UTC (08:30–22:30 in India).
INSERT INTO requests (ts, method, endpoint, status, latency_ms, user_id, region)
SELECT ts, e.method, e.endpoint, 200, 0,
       CASE WHEN random() < 0.3 THEN NULL ELSE 1 + floor(random() * 900)::int END,
       (ARRAY['ap-south-1','ap-south-1','ap-south-1','ap-southeast-1','eu-west-1'])[1 + floor(random() * 5)::int]
FROM (
  SELECT date_trunc('second', timestamptz '2024-03-01 00:00:00+00' + random() * interval '14 days') AS ts, g
  FROM generate_series(1, 26000) g
) t
CROSS JOIN LATERAL (SELECT * FROM (VALUES
    ('POST','/api/login'), ('GET','/api/search'), ('GET','/api/search'), ('GET','/api/search'),
    ('GET','/api/products'), ('GET','/api/products'), ('GET','/api/products'), ('POST','/api/cart'),
    ('POST','/api/cart'), ('POST','/api/checkout'), ('GET','/api/profile'), ('GET','/api/orders')) v(method, endpoint)
  WHERE t.g > 0 ORDER BY random() LIMIT 1) e
WHERE extract(hour FROM ts) BETWEEN 3 AND 17 OR random() < 0.35
ORDER BY ts;

-- During the incident users kept hitting "Pay" again: a retry storm on checkout.
INSERT INTO requests (ts, method, endpoint, status, latency_ms, user_id, region)
SELECT date_trunc('second', timestamptz '2024-03-08 14:00:00+00' + random() * interval '90 minutes'), 'POST', '/api/checkout', 201, 0,
       1 + floor(random() * 900)::int, 'ap-south-1'
FROM generate_series(1, 240);

DELETE FROM requests WHERE ts >= '2024-03-10 01:00' AND ts < '2024-03-10 04:00'; -- maintenance window

-- Latency: typical endpoint cost × a long-tailed random factor.
UPDATE requests SET latency_ms = round(
  CASE endpoint WHEN '/api/search' THEN 120 WHEN '/api/checkout' THEN 350 WHEN '/api/login' THEN 90
                WHEN '/api/cart' THEN 80 WHEN '/api/orders' THEN 150 ELSE 60 END
  * (0.5 + random() + CASE WHEN random() < 0.03 THEN 4 + random() * 6 ELSE 0 END));

-- Status codes: mostly 200; some 4xx; rare 5xx.
UPDATE requests SET status = CASE
  WHEN r < 0.004 THEN 500 WHEN r < 0.006 THEN 503
  WHEN r < 0.03 THEN 404 WHEN r < 0.05 AND endpoint = '/api/login' THEN 401 WHEN r < 0.055 THEN 400
  ELSE CASE WHEN method = 'POST' AND endpoint <> '/api/login' THEN 201 ELSE 200 END END
FROM (SELECT id AS rid, random() AS r FROM requests) x WHERE x.rid = requests.id;

-- The incident: checkout's payment provider timed out.
UPDATE requests SET status = CASE WHEN id % 5 < 2 THEN 504 ELSE status END,
                    latency_ms = latency_ms * 6 + 2000
WHERE endpoint = '/api/checkout' AND ts >= '2024-03-08 14:00' AND ts < '2024-03-08 15:30';
UPDATE requests SET latency_ms = latency_ms * 2
WHERE endpoint <> '/api/checkout' AND ts >= '2024-03-08 14:00' AND ts < '2024-03-08 15:30';

-- Inconsistent logging from an older client.
UPDATE requests SET endpoint = endpoint || '/' WHERE id % 53 = 0;
UPDATE requests SET endpoint = upper(endpoint) WHERE id % 89 = 0;

INSERT INTO errors (request_id, error_type, message, ts)
SELECT id,
       CASE status WHEN 504 THEN 'GatewayTimeout' WHEN 503 THEN 'ServiceUnavailable'
            ELSE (ARRAY['NullPointerException','DatabaseTimeout','DatabaseTimeout','ValidationBug'])[1 + id % 4] END,
       CASE status WHEN 504 THEN 'payment provider did not respond in 5000ms' WHEN 503 THEN 'upstream overloaded' END,
       ts + latency_ms * interval '1 millisecond'
FROM requests WHERE status >= 500 ORDER BY id;

SELECT setseed(0);
