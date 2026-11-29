import { PGlite } from '@electric-sql/pglite'

export type Cell = string | number | boolean | null
export type Result = { cols: string[]; rows: Cell[][]; message?: string }

export async function createDb(seed: string) {
  const db = new PGlite()
  await db.exec(seed)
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

// Learner SQL that manages its own transaction would escape our BEGIN/ROLLBACK sandbox.
export const touchesTx = (sql: string) => /\b(begin|commit|rollback|start\s+transaction)\b/i.test(sql.replace(/'[^']*'/g, "''"))

/** Run fn inside a transaction that is always rolled back, so the dataset never changes. */
export async function sandboxed<T>(db: PGlite, fn: () => Promise<T>): Promise<T> {
  await db.exec('BEGIN')
  try {
    return await fn()
  } finally {
    await db.exec('ROLLBACK').catch(() => {})
  }
}
