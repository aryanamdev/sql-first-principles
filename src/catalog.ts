// The course catalogue. SQL is live; the rest are announced, chosen for engineering in the AI era.
import type { IconName } from './ui/Icon'

export type Course = {
  slug: string
  title: string
  tagline: string
  icon: IconName
  status: 'live' | 'soon'
  hue: number // accent hue for the course card
  outcomes?: string[]
}

export const COURSES: Course[] = [
  {
    slug: 'sql', title: 'SQL from First Principles', icon: 'database', status: 'live', hue: 222,
    tagline: 'From your first SELECT to cohort retention, window functions and query plans, on real, messy business data.',
    outcomes: [
      'Answer real business questions with SELECT, joins and aggregates',
      'Think in the order Postgres actually runs your query',
      'Use window functions, CTEs and recursive queries with confidence',
      'Design schemas, write safe transactions and read EXPLAIN plans',
      'Build retention cohorts, funnels, MRR and anomaly detection',
    ],
  },
  { slug: 'dsa', title: 'Data Structures & Algorithms', icon: 'layers', status: 'soon', hue: 152, tagline: 'Arrays, hash maps, trees and graphs from the ground up: why each one exists and which problem it makes cheap.' },
  { slug: 'system-design', title: 'System Design', icon: 'chart', status: 'soon', hue: 28, tagline: 'Caches, queues, replicas and shards: the trade-offs behind systems that stay up under real load.' },
  { slug: 'llms', title: 'How LLMs Work', icon: 'bolt', status: 'soon', hue: 268, tagline: 'Tokens, embeddings, attention and sampling, explained from first principles, so you know what the model can and cannot do.' },
  { slug: 'ai-engineering', title: 'AI Engineering: RAG & Agents', icon: 'target', status: 'soon', hue: 190, tagline: 'Retrieval, vector search, tool calling and evaluation: building reliable products on top of models.' },
  { slug: 'security', title: 'Web Security', icon: 'lock', status: 'soon', hue: 0, tagline: 'Auth, sessions, injection, XSS and secrets: how attacks work, so you can design them out.' },
  { slug: 'networking', title: 'Networking & HTTP', icon: 'terminal', status: 'soon', hue: 205, tagline: 'What happens between typing a URL and seeing a page: DNS, TCP, TLS, HTTP and CDNs.' },
  { slug: 'distributed', title: 'Distributed Systems', icon: 'database', status: 'soon', hue: 45, tagline: 'Consistency, consensus, retries and idempotency: why things break when there is more than one machine.' },
]

export const minutes = (exercises: number) => 6 + exercises * 4 // rough reading + practice time per lesson

// Role tracks: what learners actually want to become. Each pulls modules (courses and job simulations).
export type Module = { title: string; course?: string; sim?: string } // a link target when live
export type Track = { slug: string; title: string; status: 'live' | 'soon'; pitch: string; modules: Module[] }

export const TRACKS: Track[] = [
  {
    slug: 'data-analyst', title: 'Data Analyst', status: 'live',
    pitch: 'Turn vague business questions into metrics, queries and decisions a manager acts on.',
    modules: [
      { title: 'SQL from first principles', course: 'sql' },
      { title: 'Job simulation: Fetchly (quick commerce)', sim: 'fetchly' },
      { title: 'Job simulation: Paywise (UPI payments)', sim: 'paywise' },
      { title: 'Metrics and business sense' },
      { title: 'Statistics you actually use' },
      { title: 'Dashboards and writing for decisions' },
    ],
  },
  {
    slug: 'backend', title: 'Backend Engineer', status: 'soon',
    pitch: 'Data structures as engineering decisions, APIs, and systems that stay up. Interview-ready at the end.',
    modules: [{ title: 'Data structures & algorithms' }, { title: 'SQL from first principles', course: 'sql' }, { title: 'Networking & HTTP' }, { title: 'System design' }, { title: 'Web security' }, { title: 'Distributed systems' }],
  },
  {
    slug: 'ai-product', title: 'AI-era Product & Ops Analyst', status: 'soon',
    pitch: 'Metrics, experiments and AI tools: judge what AI produces and turn it into decisions.',
    modules: [{ title: 'SQL from first principles', course: 'sql' }, { title: 'How LLMs work' }, { title: 'AI engineering: RAG & agents' }, { title: 'A/B tests and experiments' }, { title: 'Writing memos' }],
  },
]
