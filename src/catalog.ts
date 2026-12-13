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
