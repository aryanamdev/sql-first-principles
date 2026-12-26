// Job simulations: the learner joins a fictional company and works through stakeholder tickets.
// Each ticket runs the same stages: read the brief → frame the question → query it → review the AI's work → write the memo.
// Content lives in /sims/<company>/company.md and /sims/<company>/NN-*.md (YAML frontmatter + markdown).
import { parse } from 'yaml'
import type { Reasoning } from './content'

export type Person = { name: string; role: string }
export type Ticket = {
  id: string // filename, e.g. "01-slower-deliveries"
  title: string
  from: Person
  brief: string // the stakeholder's message, deliberately vague
  free?: boolean
  frame: Reasoning // pick the right metric / definition
  task?: { prompt: string; solution: string; ordered?: boolean; hints?: string[]; explain?: string } // data tickets: a graded SQL query
  decisions?: Reasoning[] // design tickets: the design choices, made in order (replaces the query stage)
  review: Reasoning // an AI-written query or conclusion with a costly flaw
  memo: { prompt: string; rubric: string[]; sample: string }
  notes: string // markdown: data notes for this ticket
}
export type Company = {
  slug: string
  name: string
  tagline: string
  industry: string
  dataset?: string // data companies only
  track: string // the role track this company belongs to
  role: string
  manager: Person
  status: 'live' | 'soon'
  welcome: string // markdown onboarding
  tickets: Ticket[]
}

export const STAGES = ['frame', 'query', 'review', 'memo'] as const
export type Stage = (typeof STAGES)[number]
export const STAGE_LABEL: Record<Stage, string> = { frame: 'Frame it', query: 'Query it', review: 'Review the AI', memo: 'Write the memo' }

/** Stage names depend on the ticket: design tickets are designed, not queried. */
export const stageLabel = (t: Ticket, s: Stage) =>
  t.decisions ? ({ frame: 'Frame it', query: 'Design it', review: 'Review the AI', memo: 'Write the design note' } as const)[s] : STAGE_LABEL[s]

export const stageKey = (c: string, t: string, s: Stage) => `sim/${c}/${t}#${s}`
export const ticketDone = (c: string, t: string, done: string[]) => STAGES.every((s) => done.includes(stageKey(c, t, s)))

function split(raw: string) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!m) throw new Error('missing frontmatter')
  return [parse(m[1]), m[2].trim()] as const
}

export function loadSims(files: Record<string, string>): Company[] {
  const by = new Map<string, Record<string, string>>()
  for (const [path, raw] of Object.entries(files)) {
    const [, slug, file] = path.match(/sims\/([^/]+)\/([^/]+)\.md$/) ?? []
    if (slug) (by.get(slug) ?? by.set(slug, {}).get(slug)!)[file] = raw
  }
  return [...by].map(([slug, f]) => {
    const [meta, welcome] = split(f.company)
    const tickets = Object.keys(f).filter((k) => k !== 'company').sort().map((id) => {
      const [t, notes] = split(f[id])
      return { id, ...t, notes } as Ticket
    })
    return { slug, status: 'live', track: 'data-analyst', ...meta, welcome, tickets } as Company
  })
}

export const SIMS = loadSims(import.meta.glob('/sims/**/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>)

/** Companies announced but not built yet: the engine takes any business with a dataset and tickets. */
export const UPCOMING: Pick<Company, 'name' | 'tagline' | 'industry' | 'role'>[] = [
  { name: 'Stayloop', industry: 'Travel, hotel bookings', role: 'Revenue Analyst', tagline: 'Pricing, cancellations and occupancy across seasons.' },
  { name: 'Learnly', industry: 'Edtech, live classes', role: 'Product Analyst', tagline: 'Funnels, completion and what makes students pay.' },
]
