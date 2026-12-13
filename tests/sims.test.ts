import { beforeAll, describe, expect, test } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { createDb, runSandboxed } from '../src/engine/db'
import { grade } from '../src/engine/grade'
import { DATASETS } from '../src/datasets'
import { SIMS, STAGES } from '../src/sims'
import type { Reasoning } from '../src/content'

const dbs: Record<string, PGlite> = {}
beforeAll(async () => {
  for (const c of SIMS) dbs[c.dataset] ??= await createDb(DATASETS[c.dataset].sql)
}, 180_000)

test('at least one live company with tickets, free ones first', () => {
  expect(SIMS.length).toBeGreaterThan(0)
  for (const c of SIMS) {
    expect(DATASETS[c.dataset], c.slug).toBeTruthy()
    expect(c.tickets.length).toBeGreaterThanOrEqual(5)
    const free = c.tickets.map((t) => !!t.free)
    expect(free.indexOf(false)).toBe(free.filter(Boolean).length) // free tickets come first
  }
  expect(STAGES).toHaveLength(4)
})

const checkReasoning = async (db: PGlite, r: Reasoning) => {
  expect(r.choices.filter((c) => c.correct)).toHaveLength(1)
  expect(r.takeaway).toBeTruthy()
  for (const c of r.choices) expect(c.why, c.text).toBeTruthy()
  for (const q of [r, ...r.choices]) {
    if (!q.sql) continue
    if (q.fails) { await expect(runSandboxed(db, q.sql)).rejects.toThrow(); continue }
    const res = await runSandboxed(db, q.sql)
    if (q.rows !== undefined) expect(res.rows.length, q.sql).toBe(q.rows)
  }
}

for (const c of SIMS) describe(c.slug, () => {
  test.each(c.tickets.map((t) => [t.id, t] as const))('%s: complete and correct', async (_, t) => {
    const db = dbs[c.dataset]
    expect(t.title && t.from.name && t.brief && t.memo.prompt && t.memo.sample).toBeTruthy()
    expect(t.memo.rubric.length).toBeGreaterThanOrEqual(3)
    await checkReasoning(db, t.frame)
    await checkReasoning(db, t.review)
    const g = await grade(db, t.task, t.task.solution)
    expect(g.msg).toBe('Correct!')
    expect(g.got.rows.length).toBeGreaterThan(0)
    if (process.env.SHOW) console.log(t.id, JSON.stringify(g.got.rows))
  })
})
