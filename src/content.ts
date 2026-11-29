import { parse } from 'yaml'
import type { Exercise } from './engine/grade'

export type Predict = {
  question: string
  sql: string
  kind: 'rowcount' | 'value' | 'error' // count rows / first cell / does it fail?
}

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
