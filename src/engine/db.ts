import { PGlite } from '@electric-sql/pglite'

export type Cell = string | number | boolean | null
export type Result = { cols: string[]; rows: Cell[][]; message?: string }

// Hidden helpers for grading engineering exercises by behaviour, not by names the learner chose.
const GRADER = `
CREATE SCHEMA grader;
-- Does this statement fail? Always rolls back its own effects.
CREATE FUNCTION grader.fails(q text) RETURNS boolean LANGUAGE plpgsql AS $g$
BEGIN
  BEGIN
    EXECUTE q;
    RAISE SQLSTATE 'GR000';
  EXCEPTION
    WHEN SQLSTATE 'GR000' THEN RETURN false;
    WHEN others THEN RETURN true;
  END;
END $g$;
-- The query plan as text (for "does this use an index?" checks).
CREATE FUNCTION grader.plan(q text) RETURNS text LANGUAGE plpgsql AS $g$
DECLARE r text; out text := '';
BEGIN
  FOR r IN EXECUTE 'EXPLAIN ' || q LOOP out := out || r || E'\\n'; END LOOP;
  RETURN out;
END $g$;
`

/** Fingerprint of everything a dataset snapshot is built from; a stale snapshot is ignored. */
export async function seedHash(seed: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(GRADER + seed)))
  return [...bytes.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Restore a database saved with dumpDataDir (much faster than seeding: no initdb, no inserts). */
export async function loadDb(tarball: ArrayBuffer) {
  const gz = new Uint8Array(tarball, 0, 2)
  const type = gz[0] === 0x1f && gz[1] === 0x8b ? 'application/x-gzip' : 'application/x-tar' // a CDN may have unzipped it already
  return PGlite.create({ loadDataDir: new Blob([tarball], { type }) })
}

export async function createDb(seed: string) {
  const db = new PGlite()
  await db.exec(seed)
  await db.exec(GRADER + 'ANALYZE;') // fresh statistics, so the planner behaves like a real database
  return db
}

/** Postgres returns numeric as string, dates as Date. Make everything display- and compare-friendly. */
export function toCell(v: unknown): Cell {
  if (v === null || v === undefined) return null
  if (v instanceof Date) {
    const iso = v.toISOString()
    return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso.replace('T', ' ').replace(/\.000Z$/, 'Z')
  }
  if (typeof v === 'bigint') return Number(v)
  if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') return v
  return JSON.stringify(v)
}

/** Run one or many statements; return the last statement that produced columns (like psql). */
export async function runSql(db: PGlite, sql: string): Promise<Result> {
  const results = await db.exec(sql, { rowMode: 'array' })
  const withCols = results.filter((r) => r.fields.length > 0).at(-1)
  if (withCols) return { cols: withCols.fields.map((f) => f.name), rows: (withCols.rows as unknown[][]).map((r) => r.map(toCell)) }
  const affected = results.reduce((n, r) => n + (r.affectedRows ?? 0), 0)
  return { cols: [], rows: [], message: `Done. ${affected} row(s) affected.` }
}

const TX = /^(begin|start\s+transaction|commit|end|rollback)(\s+(work|transaction))?\s*(?=;|$)/i

/**
 * Lessons run inside BEGIN … ROLLBACK, so a learner's own BEGIN/COMMIT/ROLLBACK would escape it.
 * Rewrite them (top-level statements only) into savepoints, which behave the same inside our transaction.
 */
export function savepointed(sql: string): string {
  let out = '', i = 0, atStart = true, depth = 0
  const copyUntil = (end: number) => { out += sql.slice(i, end); i = end }
  while (i < sql.length) {
    if (atStart) {
      const ws = /^\s*/.exec(sql.slice(i))![0]
      copyUntil(i + ws.length)
      if (sql.startsWith('--', i)) { const e = sql.indexOf('\n', i); copyUntil(e < 0 ? sql.length : e + 1); continue }
      const k = TX.exec(sql.slice(i))
      if (k) {
        const w = k[1][0].toLowerCase()
        if (w === 'b' || w === 's') { out += 'SAVEPOINT learner'; depth++ }
        else if (depth === 0) out += 'DO $$ BEGIN END $$' // COMMIT/ROLLBACK with nothing open: harmless no-op, like Postgres's warning
        else { out += w === 'r' ? 'ROLLBACK TO SAVEPOINT learner; RELEASE SAVEPOINT learner' : 'RELEASE SAVEPOINT learner'; depth-- }
        i += k[0].length
      }
      atStart = false
      continue
    }
    const c = sql[i]
    if (c === "'") { const e = sql.indexOf("'", i + 1); copyUntil(e < 0 ? sql.length : e + 1); continue }
    const dollar = c === '$' && /^\$\w*\$/.exec(sql.slice(i))
    if (dollar) { const e = sql.indexOf(dollar[0], i + dollar[0].length); copyUntil(e < 0 ? sql.length : e + dollar[0].length); continue }
    if (sql.startsWith('--', i)) { const e = sql.indexOf('\n', i); copyUntil(e < 0 ? sql.length : e + 1); continue }
    out += c; i++
    if (c === ';') atStart = true
  }
  return out
}

/** Run learner SQL in a rolled-back transaction (their own transaction statements become savepoints). */
export const runSandboxed = (db: PGlite, sql: string) => sandboxed(db, () => runSql(db, savepointed(sql)))

/** Run fn inside a transaction that is always rolled back, so the dataset never changes. */
export async function sandboxed<T>(db: PGlite, fn: () => Promise<T>): Promise<T> {
  await db.exec('BEGIN')
  try {
    return await fn()
  } finally {
    await db.exec('ROLLBACK').catch(() => {})
  }
}
