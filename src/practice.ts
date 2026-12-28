// Practice inside concept lessons: guesses in the text, Python exercises and prompt labs. Pure, so tests can check all of it.
import { parse } from 'yaml'

export type Guess = { q: string; options: string[]; answer: number; why: string }
/** A Python exercise: `tests` are assertions run after the learner's code (`printed` holds what it printed). */
export type CodeEx = { title: string; prompt: string; starter: string; solution: string; tests: string; hints?: string[] }
/** A prompt lab: rule-based checks on what the learner writes, then a prepared example of what a model would reply. */
export type Lab = { title: string; prompt: string; starter?: string; solution: string; checks: { label: string; test: string }[]; weak: string; strong: string }

/** Split a lesson body into Markdown and the ```guess blocks between it. */
export function segments(body: string): (string | Guess)[] {
  return body.split(/^```guess\n([\s\S]*?)^```$/m).map((s, i) => (i % 2 ? (parse(s) as Guess) : s)).filter((s) => typeof s !== 'string' || s.trim())
}

export const labResults = (lab: Lab, text: string) => lab.checks.map((c) => new RegExp(c.test, 'is').test(text))
