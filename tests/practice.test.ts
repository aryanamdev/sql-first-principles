import { loadPyodide } from 'pyodide'
import { beforeAll, describe, expect, test } from 'vitest'
import { runPython } from '../src/engine/python'
import { LEARN } from '../src/learn'
import { labResults, segments, type Guess } from '../src/practice'

const all = Object.values(LEARN).flat()
let py: Parameters<typeof runPython>[0]
beforeAll(async () => { py = (await loadPyodide()) as unknown as typeof py }, 60_000)

describe('Python exercises', () => {
  test.each(all.flatMap((l) => (l.code ?? []).map((x) => [`${l.course}/${l.id}: ${x.title}`, x] as const)))('%s', (_, x) => {
    expect(runPython(py, x.solution, x.tests)).toMatchObject({ passed: true })
    const start = runPython(py, x.starter, x.tests)
    expect(start.passed, 'the starter must not pass already').not.toBe(true)
    expect(start.out.length + (start.error?.length ?? 0), 'the starter shows something').toBeGreaterThan(0)
  })
  test('errors name the line, and one run leaves nothing behind for the next', () => {
    expect(runPython(py, 'x = 1\nprint(y)').error).toBe("NameError: name 'y' is not defined (line 2)")
    expect(runPython(py, 'print(x)').error).toContain('NameError')
  })
})

describe('prompt labs', () => {
  test.each(all.flatMap((l) => (l.labs ?? []).map((x) => [`${l.course}/${l.id}: ${x.title}`, x] as const)))('%s', (_, x) => {
    const names = (text: string) => x.checks.filter((_, i) => !labResults(x, text)[i]).map((c) => c.label)
    expect(names(x.solution), 'the example must pass every check').toEqual([])
    expect(names(x.starter ?? '').length, 'the starter must fail something').toBeGreaterThan(0)
    expect(x.weak && x.strong).toBeTruthy()
  })
})

test('guesses have a valid answer and an explanation', () => {
  for (const l of all) for (const g of segments(l.body).filter((s): s is Guess => typeof s !== 'string')) {
    expect(g.options[g.answer], l.id).toBeTruthy()
    expect(g.options.length, l.id).toBeGreaterThan(1)
    expect(typeof g.why, l.id).toBe('string')
    for (const o of g.options) expect(typeof o, l.id).toBe('string')
  }
})
