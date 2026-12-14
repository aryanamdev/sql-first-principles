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
