// A course card in the style of a course marketplace: thumbnail, title, one-line pitch, facts.
import { minutes, type Course } from '../catalog'
import { LEARN } from '../learn'
import { LESSONS, useStore } from '../store'
import { Icon } from './Icon'

export const courseLessons = (slug: string) => (slug === 'sql' ? LESSONS.length : LEARN[slug]?.length ?? 0)
export const courseHours = (slug: string) => {
  const m = slug === 'sql' ? LESSONS.reduce((n, l) => n + minutes(l.exercises.length), 0) : (LEARN[slug] ?? []).reduce((n, l) => n + (l.minutes ?? 8) + 3, 0)
  return Math.max(1, Math.round(m / 60))
}

export function Thumb({ c, big }: { c: Course; big?: boolean }) {
  return (
    <div className={`thumb ${big ? 'big' : ''}`} style={{ background: `hsl(${c.hue} 58% ${big ? 30 : 38}%)` }} aria-hidden>
      <Icon name={c.icon} size={big ? 64 : 40} />
    </div>
  )
}

export function CourseCard({ c }: { c: Course }) {
  const { link } = useStore()
  const n = courseLessons(c.slug)
  const live = c.status === 'live'
  return (
    <a className={`course-card ${live ? '' : 'soon'}`} {...link({ kind: 'course', course: c.slug })}>
      <Thumb c={c} />
      <h3>{c.title}</h3>
      <p className="muted small clamp2">{c.tagline}</p>
      {live
        ? <p className="small"><b>{n} lessons</b> <span className="muted">· {courseHours(c.slug)} h · narrated videos</span></p>
        : <p className="small muted">{c.syllabus.length} modules planned</p>}
      <span className={`tag ${live ? 'tag-live' : ''}`}>{live ? 'Open now' : 'Coming soon'}</span>
    </a>
  )
}
