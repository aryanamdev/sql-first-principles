import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, test } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { createDb, loadDb, runSandboxed, runSql, savepointed, seedHash } from '../src/engine/db'
import { compare, diffRows, grade } from '../src/engine/grade'
import { loadLessons } from '../src/content'
import { DATASETS } from '../src/datasets'
import { parse, toPath, type Route } from '../src/route'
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
    ...['notes', 'cheat-sheet', 'gotchas', 'patterns'].map((slug) => ({ kind: 'page' as const, slug })),
  ]
  for (const r of routes) expect(parse(toPath(r, lessons), lessons, ds)).toEqual(r)
  expect(parse('/lesson/nope', lessons, ds)).toBeNull()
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

  test.each(l.exercises.map((ex, i) => [i + 1, ex] as const))('exercise %i: solution passes, non-trivial', async (_, ex) => {
    const g = await grade(db(), ex, ex.solution)
    expect(g.msg).toBe('Correct!')
    if (!ex.check) expect(g.got.rows.length).toBeGreaterThan(0)
    expect((await grade(db(), ex, 'SELECT 1').catch(() => ({ ok: false }))).ok).toBe(false)
  })
})
