Each pattern is a working query on one of the course datasets: copy it, then swap in your tables and columns. Every template here is run by the test suite, so they're known to work.

## 1. Top N per group

**Use when:** "the 3 longest trips in each city", "best seller per category".

**Don't use when:** you need the top N overall: plain `ORDER BY … LIMIT n` is simpler.

```sql
-- dataset: rides
WITH ranked AS (
  SELECT z.city, t.id, t.distance_km,
         row_number() OVER (PARTITION BY z.city ORDER BY t.distance_km DESC, t.id) AS n
  FROM trips t JOIN surge_zones z ON z.id = t.zone_id
  WHERE t.status = 'completed'
)
SELECT city, id, distance_km FROM ranked WHERE n <= 3;
```

Ties included? Use `rank()` instead of `row_number()` (and drop the id tie-breaker).

## 2. First or latest row per entity

**Use when:** each customer's latest order, each user's first login, current status per ticket.

**Don't use when:** you only need the date itself: `max(ordered_at) … GROUP BY customer_id` is enough.

```sql
-- dataset: ecommerce
SELECT DISTINCT ON (customer_id) customer_id, id AS order_id, ordered_at, status
FROM orders
ORDER BY customer_id, ordered_at DESC, id DESC;
```

Portable version: `row_number() OVER (PARTITION BY customer_id ORDER BY ordered_at DESC) = 1`.

## 3. Deduplicate (keep one copy per key)

**Use when:** double-submitted payments, re-imported rows, duplicate sign-ups.

**Don't use when:** rows are identical in every column: `SELECT DISTINCT` does it. And add a UNIQUE constraint so it can't recur.

```sql
-- dataset: ecommerce
WITH ranked AS (
  SELECT *, row_number() OVER (PARTITION BY order_id ORDER BY paid_at, id) AS n
  FROM payments
)
SELECT id, order_id, amount, paid_at FROM ranked WHERE n = 1;   -- n > 1 = the duplicates
```

## 4. Running total

**Use when:** account balances, cumulative revenue, inventory over time.

**Don't use when:** you just need the grand total: `sum(x)`.

```sql
-- dataset: bank
SELECT account_id, posted_at, amount,
       sum(amount) OVER (PARTITION BY account_id ORDER BY posted_at, id) AS balance
FROM transactions
WHERE account_id = 7
ORDER BY posted_at, id;
```

Always make the window's ORDER BY unique (add the id), or tied rows are summed together.

## 5. Moving average

**Use when:** smoothing noisy daily metrics (traffic, signups, latency).

**Don't use when:** days can be missing: fill the gaps first (pattern 7), because `ROWS` counts rows, not days.

```sql
-- dataset: logs
WITH daily AS (SELECT ts::date AS day, count(*) AS requests FROM requests GROUP BY 1)
SELECT day, requests,
       round(avg(requests) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW), 1) AS ma7
FROM daily
ORDER BY day;
```

## 6. Period-over-period change

**Use when:** month-over-month growth, day-over-day traffic change.

**Don't use when:** periods can be missing: `lag` compares with the previous **row**, which may be two months back.

```sql
-- dataset: saas
WITH monthly AS (
  SELECT date_trunc('month', created_at)::date AS month, count(*) AS signups
  FROM accounts GROUP BY 1
)
SELECT month, signups,
       signups - lag(signups) OVER (ORDER BY month) AS change,
       round(100.0 * (signups - lag(signups) OVER (ORDER BY month)) / lag(signups) OVER (ORDER BY month), 1) AS pct
FROM monthly
ORDER BY month;
```

## 7. Fill gaps in a time series

**Use when:** charts must show zero for empty hours/days; before moving averages or lag.

**Don't use when:** the consumer (a BI tool) already fills gaps.

```sql
-- dataset: logs
SELECT h.hour, count(r.id) AS requests
FROM generate_series(timestamptz '2024-03-10 00:00', timestamptz '2024-03-10 23:00', interval '1 hour') AS h(hour)
LEFT JOIN requests r ON r.ts >= h.hour AND r.ts < h.hour + interval '1 hour'
GROUP BY h.hour
ORDER BY h.hour;
```

## 8. Pivot (rows to columns)

**Use when:** a report has categories across the top (status per month, plan per industry).

**Don't use when:** the categories are open-ended or change often; keep the long format and pivot in the BI tool.

```sql
-- dataset: saas
SELECT date_trunc('month', issued_on)::date AS month,
       count(*) FILTER (WHERE status = 'paid') AS paid,
       count(*) FILTER (WHERE status = 'open') AS open,
       count(*) FILTER (WHERE status = 'void') AS void
FROM invoices
GROUP BY 1
ORDER BY 1;
```

## 9. Anti-join (rows with no match)

**Use when:** customers who never ordered, drivers with no trips, invoices with no payment.

**Don't use when:** never use `NOT IN (subquery)` for this: one NULL in the subquery returns zero rows.

```sql
-- dataset: rides
SELECT d.id, d.name
FROM drivers d
WHERE NOT EXISTS (SELECT 1 FROM trips t WHERE t.driver_id = d.id);
```

## 10. Reconcile two lists

**Use when:** two systems should agree (orders vs payments, transfers vs ledger).

**Don't use when:** only one side can have orphans: a LEFT JOIN anti-join is simpler.

```sql
-- dataset: bank
SELECT t.id AS transfer_id, l.transfer_id AS ledger_transfer_id
FROM (SELECT id FROM transfers WHERE status = 'completed') AS t
FULL JOIN (SELECT transfer_id FROM transactions WHERE kind = 'transfer_in') AS l
  ON l.transfer_id = t.id
WHERE t.id IS NULL OR l.transfer_id IS NULL;
```

## 11. Gaps and islands (streaks)

**Use when:** consecutive login days, uptime runs, N months in a row.

**Don't use when:** "consecutive" means "within X minutes": that's sessionization (pattern 12).

```sql
-- dataset: saas
WITH days AS (
  SELECT DISTINCT user_id, occurred_at::date AS d FROM events WHERE event_name = 'login'
),
grouped AS (
  SELECT user_id, d, d - row_number() OVER (PARTITION BY user_id ORDER BY d)::int AS grp FROM days
)
SELECT user_id, min(d) AS streak_start, max(d) AS streak_end, count(*) AS days
FROM grouped
GROUP BY user_id, grp
ORDER BY days DESC, user_id
LIMIT 10;
```

## 12. Sessionization

**Use when:** grouping events into visits separated by inactivity.

**Don't use when:** your events already carry a session id from the client.

```sql
-- dataset: logs
WITH flagged AS (
  SELECT user_id, id, ts,
         CASE WHEN ts - lag(ts) OVER (PARTITION BY user_id ORDER BY ts, id) <= interval '30 minutes'
              THEN 0 ELSE 1 END AS new_session
  FROM requests WHERE user_id IS NOT NULL
)
SELECT user_id, ts, sum(new_session) OVER (PARTITION BY user_id ORDER BY ts, id) AS session
FROM flagged
WHERE user_id = 42
ORDER BY ts;
```

## 13. Cohort retention

**Use when:** "are newer users sticking around better than older ones?"

**Don't use when:** you only need overall active users: a cohort view is more work than that question needs.

```sql
-- dataset: saas
WITH u AS (SELECT id, date_trunc('month', created_at) AS cohort FROM users),
active AS (SELECT DISTINCT user_id, date_trunc('month', occurred_at) AS month
           FROM events WHERE event_name = 'login')
SELECT u.cohort::date, count(*) AS users,
       count(a.user_id) AS retained_m1,
       round(100.0 * count(a.user_id) / count(*), 1) AS pct
FROM u
LEFT JOIN active a ON a.user_id = u.id AND a.month = u.cohort + interval '1 month'
WHERE u.cohort < '2024-12-01'
GROUP BY u.cohort
ORDER BY u.cohort;
```

## 14. Funnel with a time window

**Use when:** step-by-step conversion (signup → activate → invite).

**Don't use when:** the steps aren't ordered or optional; report them as independent rates instead.

```sql
-- dataset: saas
WITH firsts AS (
  SELECT user_id,
         min(occurred_at) FILTER (WHERE event_name = 'signup')          AS signed_up,
         min(occurred_at) FILTER (WHERE event_name = 'create_project')  AS project,
         min(occurred_at) FILTER (WHERE event_name = 'invite_teammate') AS invite
  FROM events GROUP BY user_id
)
SELECT count(*) AS signups,
       count(*) FILTER (WHERE project < signed_up + interval '7 days') AS activated,
       count(*) FILTER (WHERE project < signed_up + interval '7 days'
                          AND invite  < signed_up + interval '7 days') AS invited
FROM firsts;
```

## 15. Share of total

**Use when:** each row's percentage of its group or of everything.

**Don't use when:** you only need the totals: plain GROUP BY.

```sql
-- dataset: rides
SELECT d.city, d.id AS driver_id, count(*) AS trips,
       round(100.0 * count(*) / sum(count(*)) OVER (PARTITION BY d.city), 1) AS pct_of_city
FROM trips t JOIN drivers d ON d.id = t.driver_id
WHERE t.status = 'completed'
GROUP BY d.city, d.id
ORDER BY d.city, trips DESC;
```

## 16. Median and percentiles

**Use when:** skewed values (order sizes, latency, time-to-convert).

**Don't use when:** the values are roughly symmetric and you need something additive across groups: averages can be combined, medians can't.

```sql
-- dataset: ecommerce
WITH totals AS (
  SELECT order_id, sum(quantity * unit_price) AS value FROM order_items GROUP BY order_id
)
SELECT percentile_cont(0.5)  WITHIN GROUP (ORDER BY value) AS median,
       percentile_cont(0.95) WITHIN GROUP (ORDER BY value) AS p95
FROM totals;
```

## 17. Upsert (insert or update)

**Use when:** syncing a feed, counters, "make sure this row exists with these values".

**Don't use when:** there's no unique key to conflict on; add one first.

```sql
-- dataset: ecommerce
INSERT INTO products (id, name, category, price, cost, stock)
VALUES (1, 'Wireless Earbuds', 'Electronics', 2299, 1400, 150)
ON CONFLICT (id) DO UPDATE
  SET price = EXCLUDED.price, stock = EXCLUDED.stock
RETURNING id, price, stock;
```

## 18. Walk a hierarchy

**Use when:** org charts, category trees, threaded comments, bill of materials.

**Don't use when:** the depth is fixed and small (always 2 levels): a self-join is clearer.

```sql
-- dataset: ecommerce
WITH RECURSIVE tree AS (
  SELECT id, name, title, 0 AS depth FROM employees WHERE manager_id IS NULL
  UNION ALL
  SELECT e.id, e.name, e.title, t.depth + 1
  FROM employees e JOIN tree t ON e.manager_id = t.id
  WHERE t.depth < 20                      -- safety stop for cyclic data
)
SELECT repeat('  ', depth) || name AS person, title FROM tree ORDER BY depth, id;
```
