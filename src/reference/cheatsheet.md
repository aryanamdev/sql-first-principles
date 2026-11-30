## Logical order

`FROM → JOIN → WHERE → GROUP BY → HAVING → window functions → SELECT → DISTINCT → ORDER BY → LIMIT`

WHERE can't see aliases or aggregates; HAVING can see aggregates; ORDER BY can see aliases.

## Reading

```sql
SELECT DISTINCT col, expr AS alias
FROM t
WHERE cond
ORDER BY col DESC, id
LIMIT 10 OFFSET 20;
```

| Filter | Meaning |
|---|---|
| `a IN (1, 2)` | equals any |
| `a BETWEEN 1 AND 5` | inclusive range |
| `ts >= '2024-03-01' AND ts < '2024-04-01'` | half-open range (dates) |
| `name ILIKE '%pen%'` | case-insensitive pattern |
| `x IS NULL` / `IS NOT NULL` | never `= NULL` |
| `x IS DISTINCT FROM y` | NULL-safe `<>` |

## NULL

`coalesce(x, 0)` first non-NULL · `nullif(x, 0)` NULL when equal · `count(col)` skips NULLs · `NOT IN` + NULL = no rows.

## Aggregates

```sql
SELECT key, count(*), count(DISTINCT c), sum(x), avg(x), min(x), max(x),
       count(*) FILTER (WHERE status = 'paid'),
       percentile_cont(0.5) WITHIN GROUP (ORDER BY x)
FROM t
GROUP BY key
HAVING count(*) > 5;
```

## Joins

| Join | Keeps |
|---|---|
| `JOIN … ON` | matches only |
| `LEFT JOIN` | all left rows (+ NULLs) |
| `FULL JOIN` | all rows from both |
| `CROSS JOIN` | every combination |

Anti-join: `LEFT JOIN b … WHERE b.id IS NULL` or `WHERE NOT EXISTS (…)`. Conditions on the right table of a LEFT JOIN go in `ON`.

## Subqueries and CTEs

```sql
WITH step1 AS (SELECT …),
     step2 AS (SELECT … FROM step1)
SELECT … FROM step2
WHERE x > (SELECT avg(x) FROM step1)          -- scalar
  AND id IN (SELECT id FROM step1);           -- list

WITH RECURSIVE tree AS (
  SELECT … WHERE parent_id IS NULL
  UNION ALL
  SELECT … FROM t JOIN tree ON t.parent_id = tree.id
) SELECT * FROM tree;
```

## Window functions

```sql
row_number() OVER (PARTITION BY g ORDER BY x DESC, id)
rank() / dense_rank() OVER (…)
lag(x) / lead(x) OVER (PARTITION BY g ORDER BY t)
sum(x) OVER (PARTITION BY g ORDER BY t, id)                         -- running total
avg(x) OVER (ORDER BY t ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)   -- moving avg
sum(count(*)) OVER ()                                               -- share of total
```

Filter on a window result in an outer query (CTE), never in WHERE.

## Dates and times

```sql
date_trunc('month', ts)                       -- bucket start
date_bin(interval '15 minutes', ts, origin)   -- any bucket width
extract(isodow FROM ts)  extract(hour FROM ts)
ts AT TIME ZONE 'Asia/Kolkata'                -- local wall-clock time
ts::date   now()   current_date   d2 - d1     -- days between dates
generate_series(start, stop, interval '1 day')
```

## Text and numbers

`lower(s)` `upper(s)` `trim(s)` `initcap(s)` `length(s)` `replace(s, a, b)` `split_part(s, '@', 2)` `a || b`
`round(x, 2)` `ceil(x)` `floor(x)` `abs(x)` `x::numeric / y` (avoid integer division)

## CASE

```sql
CASE WHEN x < 5 THEN 'short' WHEN x < 15 THEN 'medium' ELSE 'long' END
```

## Writing data

```sql
INSERT INTO t (a, b) VALUES (1, 'x') RETURNING id;
INSERT INTO t (a, b) SELECT … ;
UPDATE t SET a = a + 1 WHERE … RETURNING *;
DELETE FROM t WHERE …;
INSERT … ON CONFLICT (key) DO UPDATE SET a = EXCLUDED.a;   -- upsert
INSERT … ON CONFLICT (key) DO NOTHING;
UPDATE t SET … FROM other o WHERE o.id = t.other_id;       -- update with join
```

## Schema and constraints

```sql
CREATE TABLE t (
  id         serial PRIMARY KEY,
  account_id int NOT NULL REFERENCES accounts(id),
  email      text UNIQUE,
  amount     numeric(12,2) NOT NULL CHECK (amount > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE t ADD CONSTRAINT name CHECK (…);
CREATE UNIQUE INDEX ON t (lower(email));
```

## Transactions and locking

```sql
BEGIN;  …  COMMIT;   -- or ROLLBACK;
UPDATE accounts SET balance = balance - 100 WHERE id = 1 AND balance >= 100;   -- atomic + guarded
SELECT … FOR UPDATE;                                                           -- lock rows you'll change
```

## Indexes and plans

```sql
CREATE INDEX ON t (a);                 -- equality / range on a
CREATE INDEX ON t (a, b);              -- a = ? AND b range/sort
CREATE INDEX ON t (lower(email));      -- expression
CREATE INDEX ON t (ts) WHERE status >= 500;   -- partial
EXPLAIN ANALYZE SELECT …;
```

## JSONB

`j->'k'` json · `j->>'k'` text · `(j->>'n')::int` · `j @> '{"k": true}'` contains · `j ? 'k'` has key · `CREATE INDEX ON t USING gin (j)`

## Views

```sql
CREATE VIEW v AS SELECT …;                     -- always fresh
CREATE MATERIALIZED VIEW mv AS SELECT …;       -- stored snapshot
REFRESH MATERIALIZED VIEW mv;
```
