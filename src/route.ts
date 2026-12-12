// Tiny router: every page, lesson, exercise and sandbox dataset has a shareable URL.
import { useEffect, useState } from 'react'
import type { Lesson } from './content'

export type Route =
  | { kind: 'home' }
  | { kind: 'course'; course: string }
  | { kind: 'lesson'; index: number; tab: number; think?: number } // tab -1 = "Try it", n = exercise n (0-based); think n = reasoning n
  | { kind: 'sandbox'; ds: string }
  | { kind: 'page'; slug: string }
  | { kind: 'signin' }
  | { kind: 'account' }

export const PAGE_SLUGS = ['notes', 'cheat-sheet', 'gotchas', 'patterns', 'privacy'] as const

export function parse(path: string, lessons: Lesson[], datasets: string[]): Route | null {
  const [a, b, c, d] = path.split('/').filter(Boolean)
  if (!a) return { kind: 'home' }
  if (a === 'courses' && b && !c) return { kind: 'course', course: b }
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
  if (a === 'signin' && !b) return { kind: 'signin' }
  if (a === 'account' && !b) return { kind: 'account' }
  if ((PAGE_SLUGS as readonly string[]).includes(a) && !b) return { kind: 'page', slug: a }
  return null
}

export function toPath(r: Route, lessons: Lesson[]): string {
  switch (r.kind) {
    case 'home': return '/'
    case 'course': return `/courses/${r.course}`
    case 'lesson': return `/lesson/${lessons[r.index].id}` + (r.think !== undefined && r.think >= 0 ? `/think/${r.think + 1}` : r.tab >= 0 ? `/exercise/${r.tab + 1}` : '')
    case 'sandbox': return `/sandbox/${r.ds}`
    case 'signin': return '/signin'
    case 'account': return '/account'
    case 'page': return `/${r.slug}`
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
