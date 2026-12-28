// Concept courses (everything that isn't SQL): reading lessons with key ideas and Think exercises.
// Files: /learn/<course>/<NN>-<slug>.md, frontmatter { title, module, keyidea, reasoning }, body "## Why / ## What / ## How", then "## Gotcha".
// `module` is the index of the course's syllabus entry (src/catalog.ts) the lesson belongs to.
import { parse } from 'yaml'
import type { Reasoning, VideoScript } from './content'
import type { CodeEx, Lab } from './practice'

export type ReadLesson = {
  course: string
  id: string
  title: string
  module: number
  minutes?: number
  keyidea: string[]
  reasoning?: Reasoning[]
  code?: CodeEx[] // Python exercises
  labs?: Lab[] // prompt labs
  video?: VideoScript // the narrated video's own script (why, how, recap)
  body: string
  gotcha: string
}

export function parseRead(course: string, id: string, raw: string): ReadLesson {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!m) throw new Error(`${course}/${id}: missing frontmatter`)
  const [body, gotcha = ''] = m[2].split(/^## Gotcha\s*$/m)
  return { course, id, ...parse(m[1]), body: body.trim(), gotcha: gotcha.trim() }
}

export function loadLearn(files: Record<string, string>): Record<string, ReadLesson[]> {
  const out: Record<string, ReadLesson[]> = {}
  for (const [path, raw] of Object.entries(files)) {
    const [, course, id] = path.match(/learn\/([^/]+)\/([^/]+)\.md$/) ?? []
    if (course) (out[course] ??= []).push(parseRead(course, id, raw))
  }
  for (const ls of Object.values(out)) ls.sort((a, b) => a.module - b.module || a.id.localeCompare(b.id, undefined, { numeric: true }))
  return out
}

export const LEARN = loadLearn(import.meta.glob('/learn/**/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>)

export const thinkKey = (l: ReadLesson, i: number) => `learn/${l.course}/${l.id}#${i}`
export const codeKey = (l: ReadLesson, i: number) => `learn/${l.course}/${l.id}#code${i}`
export const labKey = (l: ReadLesson, i: number) => `learn/${l.course}/${l.id}#lab${i}`
export const readKey = (l: ReadLesson) => `learn/${l.course}/${l.id}#read`
export const readDone = (l: ReadLesson, done: string[]) =>
  done.includes(readKey(l)) && (l.reasoning ?? []).every((_, i) => done.includes(thinkKey(l, i)))
  && (l.code ?? []).every((_, i) => done.includes(codeKey(l, i))) && (l.labs ?? []).every((_, i) => done.includes(labKey(l, i)))
