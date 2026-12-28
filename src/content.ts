import { parse } from 'yaml'
import type { Exercise } from './engine/grade'

export type Predict = {
  question: string
  sql: string
  kind: 'rowcount' | 'value' | 'error' // count rows / first cell / does it fail?
}

// Reasoning ("Think") exercises: judge queries instead of writing them. Every choice explains itself.
export type Choice = {
  text: string // markdown
  sql?: string // a runnable query for this choice (shown, and runnable as evidence)
  correct?: boolean
  why: string
  rows?: number // asserted by tests: the query returns this many rows
  fails?: boolean // asserted by tests: the query raises an error
}
export type Reasoning = {
  kind: 'better' | 'bug' | 'tool' | 'fast' | 'concept' | 'frame' | 'ai'
  prompt: string
  sql?: string // the query under discussion (runnable)
  rows?: number
  fails?: boolean
  choices: Choice[]
  takeaway: string
}

/** One beat of a lesson video: short text on screen, a conversational line spoken over it. */
export type Beat = { show: string; say: string; code?: string; points?: string[] } // points appear one by one as the line is spoken
export type VideoScript = { why: Beat[]; how?: Beat[]; recap?: Beat[] }

export type Lesson = {
  id: string // from filename, e.g. "1-03-where"
  level: number
  title: string
  dataset: string
  example: string
  predict?: Predict
  exercises: Exercise[]
  capstone?: boolean
  keyidea: string[]
  reasoning?: Reasoning[]
  video?: VideoScript // the narrated video's own script (why, how, recap)
  body: string // markdown: ## Why / ## What / ## How
  gotcha: string // markdown after "## Gotcha"
}

export const LEVELS = ['Foundations', 'Beginner', 'Intermediate', 'Advanced', 'Engineering', 'Master']

export function parseLesson(id: string, raw: string): Lesson {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!m) throw new Error(`${id}: missing frontmatter`)
  const [body, gotcha = ''] = m[2].split(/^## Gotcha\s*$/m)
  return { id, dataset: 'ecommerce', ...parse(m[1]), body: body.trim(), gotcha: gotcha.trim() }
}

/** Lessons are any .md under /content; filename order = course order. */
export function loadLessons(files: Record<string, string>): Lesson[] {
  return Object.entries(files)
    .map(([path, raw]) => parseLesson(path.split('/').pop()!.replace(/\.md$/, ''), raw))
    .sort((a, b) => a.level - b.level || a.id.localeCompare(b.id, undefined, { numeric: true }))
}
