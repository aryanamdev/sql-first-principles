import type { PGlite } from '@electric-sql/pglite'
import { runSandboxed, runSql, sandboxed, savepointed, type Cell, type Result } from './db'

export type Exercise = {
  prompt: string
  solution: string
  ordered?: boolean // row order matters (exercise asks for ORDER BY)
  check?: string // for data-changing exercises: compare this query's output after the learner's SQL
  hints?: string[]
  explain?: string
}

// got = what the learner's SQL returned; compared/want = what was actually compared (the check query's output for DML).
export type Grade = { ok: boolean; msg: string; got: Result; compared: Result; want: Result }

// Compare by value, not by type: 12, "12" and "12.00" are equal; floats compared at 2 decimals.
const norm = (v: Cell): string => {
  if (v === null) return '∅NULL'
  if (typeof v === 'number' || (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v))) return String(Math.round(Number(v) * 100) / 100)
  return String(v)
}
const key = (r: Cell[]) => JSON.stringify(r.map(norm))
const hasDupes = (rows: Cell[][]) => new Set(rows.map(key)).size < rows.length
const show = (v: Cell) => (v === null ? 'NULL' : JSON.stringify(v))

export function compare(got: Result, want: Result, ordered = false): { ok: boolean; msg: string } {
  if (got.cols.length !== want.cols.length)
    return { ok: false, msg: `You returned ${got.cols.length} column(s), expected ${want.cols.length}. Column names don't matter, but the number and order of columns do.` }

  if (got.rows.length !== want.rows.length) {
    let msg = `You returned ${got.rows.length} row(s), expected ${want.rows.length}.`
    if (hasDupes(got.rows) && !hasDupes(want.rows)) msg += ' You have duplicate rows. Do you need DISTINCT, or is a JOIN multiplying rows?'
    else msg += got.rows.length > want.rows.length ? ' Your filter lets too much through.' : ' Your filter is too strict (or a LIMIT is off).'
    return { ok: false, msg }
  }

  const g = got.rows.map(key), w = want.rows.map(key)
  if (ordered) {
    const i = g.findIndex((k, idx) => k !== w[idx])
    if (i === -1) return { ok: true, msg: 'Correct!' }
    if ([...g].sort().join() === [...w].sort().join()) return { ok: false, msg: 'Right rows, wrong order. Check your ORDER BY (direction? tie-breaker?).' }
    const j = got.rows[i].findIndex((v, c) => norm(v) !== norm(want.rows[i][c]))
    return { ok: false, msg: `Row ${i + 1}, column ${j + 1}: you have ${show(got.rows[i][j])}, expected ${show(want.rows[i][j])}.` }
  }

  // Unordered: multiset comparison.
  const left = new Map<string, number>()
  for (const k of w) left.set(k, (left.get(k) ?? 0) + 1)
  for (let i = 0; i < g.length; i++) {
    const n = left.get(g[i]) ?? 0
    if (n === 0) return { ok: false, msg: `Right number of rows, but this row of yours isn't in the expected answer: (${got.rows[i].map(show).join(', ')}).` }
    left.set(g[i], n - 1)
  }
  return { ok: true, msg: 'Correct!' }
}

/** Grade learner SQL against the reference solution on identical (rolled-back) data. */
export async function grade(db: PGlite, ex: Exercise, sql: string): Promise<Grade> {
  const exec = (q: string) => sandboxed(db, async () => {
    const r = await runSql(db, savepointed(q))
    return ex.check ? runSql(db, ex.check) : r
  })
  const want = await exec(ex.solution)
  const got = await runSandboxed(db, sql) // what the learner sees
  const compared = ex.check ? await exec(sql) : got
  return { ...compare(compared, want, ex.ordered), got, compared, want }
}

/** Which rows to highlight in a side-by-side view: learner rows not in the answer, answer rows the learner lacks. */
export function diffRows(got: Result, want: Result, ordered = false) {
  const g = got.rows.map(key), w = want.rows.map(key)
  const extra = new Set<number>(), missing = new Set<number>()
  if (ordered) {
    g.forEach((k, i) => k !== w[i] && extra.add(i))
    w.forEach((k, i) => k !== g[i] && missing.add(i))
    return { extra, missing }
  }
  const unmatched = (from: string[], against: string[], into: Set<number>) => {
    const left = new Map<string, number>()
    for (const k of against) left.set(k, (left.get(k) ?? 0) + 1)
    from.forEach((k, i) => { const n = left.get(k) ?? 0; if (n) left.set(k, n - 1); else into.add(i) })
  }
  unmatched(g, w, extra)
  unmatched(w, g, missing)
  return { extra, missing }
}
