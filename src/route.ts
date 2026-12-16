// Tiny router: every page, lesson, exercise and sandbox dataset has a shareable URL.
import { useEffect, useState } from 'react'
import type { Lesson } from './content'
import { SIMS } from './sims'
import { TRACKS } from './catalog'
import { LEARN } from './learn'

export type Route =
  | { kind: 'home' }
  | { kind: 'course'; course: string }
  | { kind: 'lesson'; index: number; tab: number; think?: number } // tab -1 = "Try it", n = exercise n (0-based); think n = reasoning n
  | { kind: 'sandbox'; ds: string }
  | { kind: 'page'; slug: string }
  | { kind: 'signin' }
  | { kind: 'account' }
  | { kind: 'jobs' } // job simulations
  | { kind: 'sim'; company: string }
  | { kind: 'ticket'; company: string; ticket: string }
  | { kind: 'proof'; slug?: string } // your proof of work (no slug) or someone's public one
  | { kind: 'read'; course: string; lesson: string } // a concept-course lesson
  | { kind: 'track'; slug?: string } // all tracks (no slug) or one track's curriculum

export const PAGE_SLUGS = ['notes', 'cheat-sheet', 'gotchas', 'patterns', 'guide', 'colleges', 'pricing', 'terms', 'refunds', 'contact', 'privacy', 'design'] as const

export function parse(path: string, lessons: Lesson[], datasets: string[]): Route | null {
  const [a, b, c, d] = path.split('/').filter(Boolean)
  if (!a) return { kind: 'home' }
  if (a === 'courses' && b && !c) return { kind: 'course', course: b }
  if (a === 'courses' && b && c && !d) return LEARN[b]?.some((l) => l.id === c) ? { kind: 'read', course: b, lesson: c } : null
  if (a === 'lesson') {
    const index = lessons.findIndex((l) => l.id === b)
    if (index < 0) return null
    if (c === 'think') {
      const t = Number(d)
      if (t >= 1 && t <= (lessons[index].reasoning?.length ?? 0)) return { kind: 'lesson', index, tab: -1, think: t - 1 }
    }
    const n = c === 'exercise' ? Number(d) : 0
    const tab = n >= 1 && n <= lessons[index].exercises.length ? n - 1 : -1
    return { kind: 'lesson', index, tab }
  }
  if (a === 'sandbox') return { kind: 'sandbox', ds: datasets.includes(b) ? b : datasets[0] }
  if (a === 'jobs') {
    if (!b) return { kind: 'jobs' }
    const co = SIMS.find((x) => x.slug === b)
    if (!co || d) return null
    if (!c) return { kind: 'sim', company: co.slug }
    return co.tickets.some((t) => t.id === c) ? { kind: 'ticket', company: co.slug, ticket: c } : { kind: 'sim', company: co.slug }
  }
  if (a === 'tracks' && !c) return !b ? { kind: 'track' } : TRACKS.some((t) => t.slug === b) ? { kind: 'track', slug: b } : null
  if (a === 'proof' && !b) return { kind: 'proof' }
  if (a === 'p' && b && /^[a-z0-9-]{3,40}$/.test(b) && !c) return { kind: 'proof', slug: b }
  if (a === 'signin' && !b) return { kind: 'signin' }
  if (a === 'account' && !b) return { kind: 'account' }
  if ((PAGE_SLUGS as readonly string[]).includes(a) && !b) return { kind: 'page', slug: a }
  return null
}

export function toPath(r: Route, lessons: Lesson[]): string {
  switch (r.kind) {
    case 'home': return '/'
    case 'course': return `/courses/${r.course}`
    case 'read': return `/courses/${r.course}/${r.lesson}`
    case 'lesson': return `/lesson/${lessons[r.index].id}` + (r.think !== undefined && r.think >= 0 ? `/think/${r.think + 1}` : r.tab >= 0 ? `/exercise/${r.tab + 1}` : '')
    case 'sandbox': return `/sandbox/${r.ds}`
    case 'signin': return '/signin'
    case 'account': return '/account'
    case 'page': return `/${r.slug}`
    case 'jobs': return '/jobs'
    case 'sim': return `/jobs/${r.company}`
    case 'ticket': return `/jobs/${r.company}/${r.ticket}`
    case 'proof': return r.slug ? `/p/${r.slug}` : '/proof'
    case 'track': return r.slug ? `/tracks/${r.slug}` : '/tracks'
  }
}

/** The lesson to resume: the last one visited. */
export const lastLesson = (lessons: Lesson[]) => {
  const id = localStorage.getItem('lastLesson')
  const i = lessons.findIndex((l) => l.id === id)
  return i < 0 ? null : i
}

/** Current route from the address bar; `go` pushes a new history entry. Unknown paths go home. */
export function useRoute(lessons: Lesson[], datasets: string[]) {
  const resolve = (): Route => {
    const r = parse(location.pathname, lessons, datasets) ?? { kind: 'home' }
    const canonical = toPath(r, lessons)
    if (canonical !== location.pathname) history.replaceState(null, '', canonical + location.search + location.hash)
    if (r.kind === 'lesson') localStorage.setItem('lastLesson', lessons[r.index].id)
    return r
  }
  const [route, setRoute] = useState<Route>(resolve)
  useEffect(() => {
    const onPop = () => setRoute(resolve())
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const go = (r: Route) => {
    const p = toPath(r, lessons)
    if (p !== location.pathname) history.pushState(null, '', p)
    if (r.kind === 'lesson') localStorage.setItem('lastLesson', lessons[r.index].id)
    setRoute(r)
    if (r.kind !== 'lesson') scrollTo(0, 0)
    document.querySelector('.lesson-scroll')?.scrollTo(0, 0)
  }
  return [route, go] as const
}
