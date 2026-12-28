import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, test } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { createDb, loadDb, runSandboxed, runSql, savepointed, seedHash } from '../src/engine/db'
import { compare, diffRows, grade } from '../src/engine/grade'
import { loadLessons } from '../src/content'
import { DATASETS } from '../src/datasets'
import { parse, toPath, type Route } from '../src/route'
import { compile, type Spec } from '../src/viz/compile'
import { lint, statements } from '../src/editor/analyze'
import { clipKey, speakable } from '../src/viz/voice'
import { parse as parseYaml } from 'yaml'
import patterns from '../src/reference/patterns.md?raw'
import cheatsheet from '../src/reference/cheatsheet.md?raw'

const root = join(__dirname, '..')
const files: Record<string, string> = {}
for (const dir of readdirSync(join(root, 'content')))
  for (const f of readdirSync(join(root, 'content', dir))) files[`/content/${dir}/${f}`] = readFileSync(join(root, 'content', dir, f), 'utf8')
const lessons = loadLessons(files)

// One database per dataset, all booted up front (in parallel).
const dbs: Record<string, PGlite> = {}
beforeAll(async () => {
  await Promise.all(Object.entries(DATASETS).map(async ([k, d]) => { dbs[k] = await createDb(d.sql) }))
}, 120_000)

test('every dataset seeds and has data', async () => {
  for (const [k, db] of Object.entries(dbs)) {
    const r = await runSql(db, `SELECT count(*) FROM pg_tables WHERE schemaname = 'public'`)
    expect(r.rows[0][0], k).toBeGreaterThanOrEqual(2)
  }
})

test('grader diffs', () => {
  const r = (rows: (string | number | null)[][]) => ({ cols: rows[0]?.map((_, i) => `c${i}`) ?? ['c0'], rows })
  expect(compare(r([[1], [2]]), r([[2], [1]])).ok).toBe(true)
  expect(compare(r([[1], [2]]), r([[2], [1]]), true).msg).toMatch(/wrong order/)
  expect(compare(r([[1], [1]]), r([[1]])).msg).toMatch(/duplicate/)
  expect(compare(r([['12.00']]), r([[12]])).ok).toBe(true)
  expect(compare(r([[null]]), r([['NULL']])).ok).toBe(false)
  expect(compare(r([[1, 2]]), r([[1]])).msg).toMatch(/2 column/)
  // Highlighting: unordered matches as multisets; ordered compares position by position.
  expect(diffRows(r([[1], [2], [2]]), r([[2], [3]]))).toEqual({ extra: new Set([0, 2]), missing: new Set([1]) })
  expect(diffRows(r([[1], [2]]), r([[2], [1]]), true)).toEqual({ extra: new Set([0, 1]), missing: new Set([0, 1]) })
})

test('learner transactions become savepoints', async () => {
  expect(savepointed("BEGIN; UPDATE t SET a = 'commit;'; COMMIT;")).toBe("SAVEPOINT learner; UPDATE t SET a = 'commit;'; RELEASE SAVEPOINT learner;")
  expect(savepointed('rollback')).toBe('DO $$ BEGIN END $$')
  expect(savepointed('DO $x$ BEGIN END $x$; begin work;\nrollback;')).toBe('DO $x$ BEGIN END $x$; SAVEPOINT learner;\nROLLBACK TO SAVEPOINT learner; RELEASE SAVEPOINT learner;')
  // End to end: a learner's ROLLBACK undoes their change but not our sandbox; COMMIT can't escape it.
  const db = dbs.bank
  const r = await runSandboxed(db, 'BEGIN; DELETE FROM transactions; ROLLBACK; SELECT count(*) FROM transactions;')
  expect(r.rows[0][0]).toBeGreaterThan(0)
  await runSandboxed(db, 'BEGIN; DELETE FROM transactions; DELETE FROM transfers; COMMIT;')
  expect((await runSql(db, 'SELECT count(*) FROM transfers')).rows[0][0]).toBeGreaterThan(0)
  expect((await runSql(db, `SELECT grader.fails('SELECT 1/0'), grader.fails('DELETE FROM transactions')`)).rows[0]).toEqual([true, false])
  expect((await runSql(db, 'SELECT count(*) FROM transactions')).rows[0][0]).toBeGreaterThan(0)
})

// Every pattern template is tagged with its dataset and must run and return rows.
const blocks = (doc: string) => [...doc.matchAll(/```sql\n([\s\S]*?)```/g)].map((m) => m[1])
test.each(blocks(patterns).map((b, i) => [i + 1, b] as const))('pattern %i runs', async (_, sql) => {
  const ds = /^-- dataset: (\w+)/.exec(sql)?.[1]
  expect(ds, 'every pattern starts with -- dataset: x').toBeTruthy()
  const r = await runSandboxed(dbs[ds!], sql)
  expect(r.rows.length).toBeGreaterThan(0)
})
test('every lesson, exercise, sandbox and page has a round-tripping URL', () => {
  const ds = Object.keys(DATASETS)
  const routes: Route[] = [
    ...lessons.flatMap((l, index) => [-1, ...l.exercises.map((_, i) => i)].map((tab) => ({ kind: 'lesson' as const, index, tab }))),
    ...ds.map((d) => ({ kind: 'sandbox' as const, ds: d })),
    ...['notes', 'cheat-sheet', 'gotchas', 'patterns', 'privacy'].map((slug) => ({ kind: 'page' as const, slug })),
    { kind: 'home' }, { kind: 'course', course: 'sql' }, { kind: 'signin' }, { kind: 'account' },
  ]
  for (const r of routes) expect(parse(toPath(r, lessons), lessons, ds)).toEqual(r)
  expect(parse('/lesson/nope', lessons, ds)).toBeNull()
  expect(parse('/', lessons, ds)).toEqual({ kind: 'home' })
  expect(parse('/lesson/1-03-where/exercise/99', lessons, ds)).toEqual({ kind: 'lesson', index: lessons.findIndex((l) => l.id === '1-03-where'), tab: -1 })
})
test('a dumped dataset restores with data and grader helpers intact', async () => {
  const tar = await dbs.bank.dumpDataDir('gzip')
  const db = await loadDb(await tar.arrayBuffer())
  expect((await runSql(db, `SELECT count(*), grader.fails('SELECT 1/0') FROM transfers`)).rows[0]).toEqual([300, true])
  await db.close()
  expect(await seedHash('x')).toBe(await seedHash('x'))
  expect(await seedHash('x')).not.toBe(await seedHash('y'))
}, 30_000)
test('diagram engine: joins, buckets and windows compute the right results', () => {
  const last = (spec: Spec) => compile(spec).at(-1)!.tables
  const L = { name: 'drivers', cols: ['id', 'name'], rows: [[1, 'Ravi'], [2, 'Suresh'], [3, 'Anil']] }
  const R = { name: 'trips', cols: ['id', 'driver_id'], rows: [[50, 1], [51, 1], [52, 2], [53, 9]] }
  const out = (kind: 'inner' | 'left' | 'full' | 'cross') => last({ type: 'join', kind, left: L, right: R, on: ['id', 'driver_id'] }).find((t) => t.title === 'result')!.rows.length
  expect([out('inner'), out('left'), out('full'), out('cross')]).toEqual([3, 4, 5, 12])
  const g = last({ type: 'groupby', table: { name: 't', cols: ['k', 'v'], rows: [['a', 1], ['b', 2], ['a', 3]] }, by: 'k', agg: 'sum:v' })
  expect(g.find((t) => t.title === 'result')!.rows.map((r) => r.cells)).toEqual([['a', 4], ['b', 2]])
  const w = (func: string, frame?: 'all' | 'running' | number) => last({ type: 'window', table: { name: 't', cols: ['id', 'p', 'x'], rows: [[1, 'a', 10], [2, 'a', 20], [3, 'b', 5], [4, 'a', 30]] }, partition: 'p', order: 'id', func, frame })[0].rows.map((r) => r.cells.at(-1))
  expect(w('sum:x', 'running')).toEqual([10, 30, 60, 5])
  expect(w('sum:x')).toEqual([60, 60, 60, 5])
  expect(w('avg:x', 1)).toEqual([10, 15, 25, 5])
  expect(w('row_number')).toEqual([1, 2, 3, 1])
  expect(w('lag:x')).toEqual([null, 10, 20, null])
})

test('every diagram in every lesson compiles', () => {
  let n = 0
  for (const l of lessons) for (const m of (l.body + l.gotcha).matchAll(/```viz\n([\s\S]*?)```/g)) {
    const frames = compile(parseYaml(m[1]))
    expect(frames.length, l.id).toBeGreaterThan(1)
    n++
  }
  expect(n).toBeGreaterThan(20)
  expect(lessons.reduce((k, l) => k + (l.reasoning?.length ?? 0), 0)).toBeGreaterThanOrEqual(20)
})

test('live hints catch common mistakes and leave correct SQL alone', () => {
  const msgs = (q: string) => lint(q).map((h) => h.message.split(' ').slice(0, 3).join(' '))
  expect(msgs('SELECT * FROM t WHERE email = NULL')[0]).toMatch(/Nothing is ever/)
  expect(msgs('SELECT a, FROM t')[0]).toMatch(/Remove the comma/)
  expect(msgs('SELECT status FROM orders WHERE count(*) > 5 GROUP BY status')[0]).toMatch(/WHERE runs before/)
  expect(msgs('SELECT a FROM t GROUP BY a WHERE a > 1')[0]).toMatch(/WHERE must come/)
  expect(msgs(`SELECT * FROM t WHERE city = "Pune"`)[0]).toMatch(/Double quotes mean/)
  expect(msgs('SELECT * FROM t WHERE id NOT IN (SELECT x FROM u)')[0]).toMatch(/If this subquery/)
  // Strings, subqueries and HAVING must not trigger false alarms.
  expect(lint(`SELECT 'a = NULL, from' AS x FROM t WHERE id IN (SELECT max(id) FROM u) GROUP BY x HAVING count(*) > 1 ORDER BY x LIMIT 5`)).toEqual([])
  expect(lint(`WITH s AS (SELECT a FROM t ORDER BY a) SELECT * FROM s WHERE a IS NULL`)).toEqual([])
  // Every model solution in the course is free of errors (warnings like NOT IN advice are allowed).
  for (const l of lessons) for (const ex of l.exercises) expect(lint(ex.solution).filter((h) => h.severity === 'error'), `${l.id}: ${ex.solution}`).toEqual([])
  expect(statements('SELECT 1 UNION SELECT 2; SELECT 3').length).toBe(3)
})

test('narration reads SQL symbols as words and keys lines stably', () => {
  expect(speakable("count(*) of rows where city <> 'Mumbai' → 3")).toBe('count star of rows where city not equal to Mumbai, then 3')
  expect(speakable("it's the column's type, so that's 'text'")).toBe("it's the column's type, so that's text") // apostrophes survive, quotes don't
  expect(clipKey('Hello')).toBe(clipKey('Hello'))
  expect(clipKey('Hello')).not.toBe(clipKey('Hello there'))
})

test('cheat sheet has content', () => expect(blocks(cheatsheet).length).toBeGreaterThan(5))

describe.each(lessons.map((l) => [l.id, l] as const))('%s', (_, l) => {
  const db = () => dbs[l.dataset]
  test('structure', () => {
    expect(Object.keys(DATASETS)).toContain(l.dataset)
    expect(l.title).toBeTruthy()
    expect(l.example).toBeTruthy()
    expect(l.gotcha).toBeTruthy()
    expect(l.keyidea.length).toBeGreaterThanOrEqual(3)
    expect(l.keyidea.length).toBeLessThanOrEqual(5)
    // An unquoted "a: b" in YAML silently becomes a map; every bullet and hint must be plain text.
    for (const t of [l.title, ...l.keyidea, ...l.exercises.flatMap((e) => e.hints ?? [])]) expect(typeof t).toBe('string')
    expect(l.exercises.length).toBeGreaterThanOrEqual(2)
    expect(l.exercises.length).toBeLessThanOrEqual(4)
    if (!l.capstone) {
      for (const h of ['## Why', '## What', '## How']) expect(l.body).toContain(h)
      expect(l.predict).toBeTruthy()
      for (const ex of l.exercises) expect(ex.hints).toHaveLength(3)
    }
  })

  test('example and predict run', async () => {
    await runSandboxed(db(), l.example)
    if (l.predict && l.predict.kind !== 'error') await runSandboxed(db(), l.predict!.sql)
  })

  // Reasoning exercises: one right answer, every query behaves as the explanations claim.
  test.each((l.reasoning ?? []).map((r, i) => [i + 1, r] as const))('think %i: one right answer, queries behave as claimed', async (_, r) => {
    expect(r.choices.filter((c) => c.correct)).toHaveLength(1)
    expect(r.takeaway).toBeTruthy()
    for (const c of r.choices) expect(c.why, c.text).toBeTruthy()
    for (const q of [r, ...r.choices]) {
      if (!q.sql) continue
      if (q.fails) { await expect(runSandboxed(db(), q.sql)).rejects.toThrow(); continue }
      const res = await runSandboxed(db(), q.sql)
      if (q.rows !== undefined) expect(res.rows.length, q.sql).toBe(q.rows)
    }
  })

  test.each(l.exercises.map((ex, i) => [i + 1, ex] as const))('exercise %i: solution passes, non-trivial', async (_, ex) => {
    const g = await grade(db(), ex, ex.solution)
    expect(g.msg).toBe('Correct!')
    if (!ex.check) expect(g.got.rows.length).toBeGreaterThan(0)
    expect((await grade(db(), ex, 'SELECT 1').catch(() => ({ ok: false }))).ok).toBe(false)
  })
})

test('every SQL lesson has its own lecture script', () => {
  for (const l of lessons) {
    expect(l.video?.why?.length, l.id).toBeGreaterThan(0)
    expect(l.video?.how?.length, l.id).toBeGreaterThan(0)
    expect(l.video?.recap?.length, l.id).toBeGreaterThan(0)
  }
})
