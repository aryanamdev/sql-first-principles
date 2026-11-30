-- "Tasklane": a B2B project-management SaaS. Accounts sign up from Jan 2023; data runs to 31 Dec 2024.
-- Messy: country typed inconsistently or missing, users who never came back, upgrades AND churn,
-- open (unpaid) and void invoices. Plans: starter $49/mo, pro $149/mo, enterprise (negotiated).
SET TimeZone = 'UTC';

CREATE TABLE accounts (
  id         serial PRIMARY KEY,
  company    text NOT NULL,
  country    text,
  industry   text NOT NULL,
  created_at timestamptz NOT NULL
);

CREATE TABLE users (
  id           serial PRIMARY KEY,
  account_id   integer NOT NULL REFERENCES accounts(id),
  email        text NOT NULL,
  role         text NOT NULL,          -- owner | admin | member
  created_at   timestamptz NOT NULL,
  last_seen_at timestamptz             -- NULL = signed up, never logged in again
);

CREATE TABLE subscriptions (
  id         serial PRIMARY KEY,
  account_id integer NOT NULL REFERENCES accounts(id),
  plan       text NOT NULL,            -- starter | pro | enterprise
  mrr        numeric(8,2) NOT NULL,    -- monthly recurring revenue, USD
  started_on date NOT NULL,
  ended_on   date                      -- NULL = still active
);

CREATE TABLE invoices (
  id              serial PRIMARY KEY,
  account_id      integer NOT NULL REFERENCES accounts(id),
  subscription_id integer NOT NULL REFERENCES subscriptions(id),
  issued_on       date NOT NULL,
  amount          numeric(8,2) NOT NULL,
  status          text NOT NULL,       -- paid | open | void
  paid_on         date
);

CREATE TABLE events (
  id          serial PRIMARY KEY,
  user_id     integer NOT NULL REFERENCES users(id),
  event_name  text NOT NULL,           -- signup | create_project | invite_teammate | login
  occurred_at timestamptz NOT NULL,
  properties  jsonb                    -- event details sent by the app (shape depends on event_name)
);

SELECT setseed(0.31);

INSERT INTO accounts (company, country, industry, created_at)
SELECT p || ' ' || s,
       (ARRAY['India','USA','United States','UK','Germany','Singapore','india','USA','India','UK'])[1 + floor(random() * 10)::int],
       (ARRAY['Software','Agency','Retail','Education','Healthcare','Finance'])[1 + g % 6],
       date_trunc('second', timestamptz '2023-01-01 00:00:00+00' + (g - 1) * interval '4 days 6 hours' + random() * interval '3 days')
FROM generate_series(1, 150) g
CROSS JOIN LATERAL (SELECT
  (ARRAY['Blue','Bright','North','Swift','Pixel','Green','Urban','Nimbus','Peak','Coral','Iron','Lotus','Silver','Quantum','Maple'])[1 + g % 15] AS p,
  (ARRAY['Labs','Works','Studio','Systems','Digital','Co','Partners','Tech','Media','Collective'])[1 + (g * 7) % 10] AS s) n;
UPDATE accounts SET country = NULL WHERE id % 13 = 0;

-- 1–8 users per account; the first one is the owner.
INSERT INTO users (account_id, email, role, created_at)
SELECT a.id,
       lower(fn) || '.' || k || '@' || lower(replace(a.company, ' ', '')) || '.com',
       CASE WHEN k = 1 THEN 'owner' WHEN k = 2 THEN 'admin' ELSE 'member' END,
       CASE WHEN k = 1 THEN a.created_at ELSE date_trunc('second', a.created_at + random() * interval '60 days') END
FROM accounts a
CROSS JOIN LATERAL generate_series(1, 1 + (a.id * 7) % 8) k
CROSS JOIN LATERAL (SELECT (ARRAY['alex','sam','maria','li','omar','priya','tom','anna','raj','eva','ken','zara'])[1 + floor(random() * 12)::int] AS fn WHERE k > 0) n
ORDER BY a.id, k;
UPDATE users SET email = upper(left(email, 1)) || substr(email, 2) WHERE id % 37 = 0; -- someone typed a capital

-- Subscription lifecycle: trial-only, starter, upgrades to pro/enterprise, churn.
DO $$
DECLARE
  a record; d date; snap date := '2024-12-31'; p text; m numeric; nxt date;
BEGIN
  FOR a IN SELECT id, created_at::date AS c FROM accounts ORDER BY id LOOP
    CONTINUE WHEN random() < 0.15;               -- never converted from the free trial
    d := a.c + 14;                                -- 14-day trial
    CONTINUE WHEN d > snap;
    p := 'starter'; m := 49;
    LOOP
      IF p = 'starter' AND random() < 0.40 THEN
        nxt := d + (60 + floor(random() * 180))::int;            -- upgrade later
        IF nxt <= snap THEN
          INSERT INTO subscriptions (account_id, plan, mrr, started_on, ended_on) VALUES (a.id, p, m, d, nxt);
          d := nxt;
          IF random() < 0.2 THEN p := 'enterprise'; m := 499 + 100 * (a.id % 4); ELSE p := 'pro'; m := 149; END IF;
          CONTINUE;
        END IF;
      END IF;
      nxt := CASE WHEN random() < 0.30 THEN d + (30 + floor(random() * 330))::int END;  -- churn?
      IF nxt > snap THEN nxt := NULL; END IF;
      INSERT INTO subscriptions (account_id, plan, mrr, started_on, ended_on) VALUES (a.id, p, m, d, nxt);
      EXIT;
    END LOOP;
  END LOOP;
END $$;

-- One invoice per month while the subscription is live.
INSERT INTO invoices (account_id, subscription_id, issued_on, amount, status, paid_on)
SELECT s.account_id, s.id, i::date, s.mrr, st.status,
       CASE WHEN st.status = 'paid' THEN i::date + floor(random() * 12)::int END
FROM subscriptions s
CROSS JOIN LATERAL generate_series(s.started_on, coalesce(s.ended_on - 1, date '2024-12-31'), interval '1 month') i
CROSS JOIN LATERAL (SELECT CASE WHEN r < 0.03 THEN 'void' WHEN r < 0.08 OR i >= '2024-12-15' AND r < 0.5 THEN 'open' ELSE 'paid' END AS status
                    FROM (SELECT random() AS r WHERE i IS NOT NULL) x) st
ORDER BY s.id, i;

-- Product analytics events: a signup funnel, then daily logins (every 10th user is a power user).
INSERT INTO events (user_id, event_name, occurred_at)
SELECT id, 'signup', created_at FROM users;

INSERT INTO events (user_id, event_name, occurred_at)
SELECT id, 'create_project', created_at + (10 + floor(random() * 4000)::int) * interval '1 minute'
FROM users WHERE random() < 0.75;

INSERT INTO events (user_id, event_name, occurred_at)
SELECT e.user_id, 'invite_teammate', e.occurred_at + (30 + floor(random() * 5000)::int) * interval '1 minute'
FROM events e WHERE e.event_name = 'create_project' AND random() < 0.55;

INSERT INTO events (user_id, event_name, occurred_at)
SELECT u.id, 'login', date_trunc('second', u.created_at + day * interval '1 day' + random() * interval '10 hours')
FROM users u
CROSS JOIN LATERAL generate_series(1, 90) day
WHERE u.id % 9 <> 4                                         -- some users never come back
  AND u.created_at + day * interval '1 day' < '2025-01-01'
  AND random() + day * 0 < CASE WHEN u.id % 10 = 0 THEN 0.85 ELSE 0.25 END; -- (day * 0 keeps random() per row, not per user)

-- Event properties as JSON. Older app versions didn't send the device for some logins.
UPDATE events SET properties = CASE event_name
  WHEN 'login' THEN jsonb_build_object('device', (ARRAY['web','web','ios','android'])[1 + id % 4],
                                       'app_version', (ARRAY['3.1.0','3.2.0','3.2.1'])[1 + (id / 7) % 3])
  WHEN 'create_project' THEN jsonb_build_object('template', (ARRAY['blank','kanban','roadmap','sprint'])[1 + id % 4],
                                                'private', id % 3 = 0)
  WHEN 'invite_teammate' THEN jsonb_build_object('via', CASE WHEN id % 5 = 0 THEN 'link' ELSE 'email' END,
                                                 'invitees', 1 + id % 4)
  ELSE jsonb_build_object('source', (ARRAY['google','direct','referral','linkedin'])[1 + id % 4])
END;
UPDATE events SET properties = properties - 'device' WHERE event_name = 'login' AND id % 50 = 0;

UPDATE users u SET last_seen_at = l.last
FROM (SELECT user_id, max(occurred_at) AS last FROM events WHERE event_name = 'login' GROUP BY user_id) l
WHERE l.user_id = u.id;

CREATE INDEX events_user_event_idx ON events (user_id, event_name);

SELECT setseed(0);
