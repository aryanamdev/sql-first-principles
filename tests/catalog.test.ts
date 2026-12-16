import { describe, expect, it } from 'vitest'
import { COURSES, TRACKS } from '../src/catalog'
import { SIMS } from '../src/sims'

describe('curricula', () => {
  it('every unit points at a real course (and real levels) or a real simulation', () => {
    for (const u of TRACKS.flatMap((t) => t.phases.flatMap((p) => p.units))) {
      if (u.sim) { expect(SIMS.some((s) => s.slug === u.sim), u.title).toBe(true); continue }
      const c = COURSES.find((x) => x.slug === u.course)
      expect(c, u.title).toBeTruthy()
      for (const lv of u.levels ?? []) expect(c!.syllabus[lv], `${u.title} level ${lv}`).toBeTruthy()
    }
  })
})

import { LEARN } from '../src/learn'

describe('concept courses', () => {
  it('have lessons for every course marked live (except SQL, which has its own player)', () => {
    for (const c of COURSES.filter((x) => x.status === 'live' && x.slug !== 'sql')) expect(LEARN[c.slug]?.length, c.slug).toBeGreaterThan(0)
  })
  for (const [course, lessons] of Object.entries(LEARN)) {
    const c = COURSES.find((x) => x.slug === course)
    it(`${course}: every lesson is complete and in a real module`, () => {
      expect(c, course).toBeTruthy()
      for (const l of lessons) {
        expect(l.title, l.id).toBeTruthy()
        expect(c!.syllabus[l.module], `${l.id} module ${l.module}`).toBeTruthy()
        expect(l.keyidea.length, l.id).toBeGreaterThan(0)
        for (const k of l.keyidea) expect(typeof k, `${l.id}: key idea must be text (quote it if it has ': ')`).toBe('string')
        expect(l.body, l.id).toMatch(/^## Why/m)
        expect(l.body, l.id).toMatch(/^## How/m)
        expect(l.video, `${l.id}: needs a video script`).toBeTruthy()
        for (const b of [...l.video!.why, ...(l.video!.how ?? []), ...(l.video!.recap ?? [])]) {
          expect(typeof b.show, l.id).toBe('string'); expect(typeof b.say, l.id).toBe('string')
        }
        for (const r of l.reasoning ?? []) {
          expect(r.choices.filter((x) => x.correct).length, `${l.id}: one correct choice`).toBe(1)
          expect(r.takeaway, l.id).toBeTruthy()
          for (const ch of r.choices) { expect(typeof ch.why, l.id).toBe('string'); expect(typeof ch.text, l.id).toBe('string') }
          expect(typeof r.prompt, l.id).toBe('string')
        }
      }
    })
    it(`${course}: every module has at least one lesson`, () => {
      c!.syllabus.forEach((_, i) => expect(lessons.some((l) => l.module === i), `${course} module ${i}`).toBe(true))
    })
  }
})
