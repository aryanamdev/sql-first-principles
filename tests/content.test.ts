import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, test } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { createDb, runSql, sandboxed } from '../src/engine/db'
import { compare, grade } from '../src/engine/grade'
import { loadLessons } from '../src/content'
import { DATASETS } from '../src/datasets'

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
})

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
    await sandboxed(db(), () => runSql(db(), l.example))
    if (l.predict && l.predict.kind !== 'error') await sandboxed(db(), () => runSql(db(), l.predict!.sql))
    if (l.predict?.kind === 'error') await expect(sandboxed(db(), () => runSql(db(), l.predict!.sql))).rejects.toThrow()
  })

  test.each(l.exercises.map((ex, i) => [i + 1, ex] as const))('exercise %i: solution passes, non-trivial', async (_, ex) => {
    const g = await grade(db(), ex, ex.solution)
    expect(g.msg).toBe('Correct!')
    if (!ex.check) expect(g.got.rows.length).toBeGreaterThan(0)
    expect((await grade(db(), ex, 'SELECT 1')).ok).toBe(false)
  })
})
