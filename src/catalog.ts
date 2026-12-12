// The course catalogue. SQL is live; the others are announced so the platform can grow beyond SQL.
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
  { slug: 'python', title: 'Python for Data Analysis', icon: 'code', status: 'soon', hue: 152, tagline: 'Pandas from first principles: tables, filters, group-bys and joins, mapped to the SQL you already know.' },
  { slug: 'modelling', title: 'Data Modelling & Warehousing', icon: 'layers', status: 'soon', hue: 28, tagline: 'Facts, dimensions, slowly changing data and dbt: how analytics teams structure data at scale.' },
]

export const minutes = (exercises: number) => 6 + exercises * 4 // rough reading + practice time per lesson
