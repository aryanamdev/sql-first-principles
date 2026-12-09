// Tiny router: every lesson, exercise, sandbox dataset and reference page has a shareable URL.
import { useEffect, useState } from 'react'
import type { Lesson } from './content'

export type Route =
  | { kind: 'lesson'; index: number; tab: number } // tab -1 = "Try it", n = exercise n (0-based)
  | { kind: 'sandbox'; ds: string }
  | { kind: 'page'; slug: string }

export const PAGE_SLUGS = ['notes', 'cheat-sheet', 'gotchas', 'patterns', 'privacy'] as const

export function parse(path: string, lessons: Lesson[], datasets: string[]): Route | null {
  const [a, b, c, d] = path.split('/').filter(Boolean)
  if (a === 'lesson') {
    const index = lessons.findIndex((l) => l.id === b)
    if (index < 0) return null
    const n = c === 'exercise' ? Number(d) : 0
    const tab = n >= 1 && n <= lessons[index].exercises.length ? n - 1 : -1
    return { kind: 'lesson', index, tab }
  }
  if (a === 'sandbox') return { kind: 'sandbox', ds: datasets.includes(b) ? b : datasets[0] }
  if ((PAGE_SLUGS as readonly string[]).includes(a) && !b) return { kind: 'page', slug: a }
  return null
}

export function toPath(r: Route, lessons: Lesson[]): string {
  if (r.kind === 'lesson') return `/lesson/${lessons[r.index].id}` + (r.tab >= 0 ? `/exercise/${r.tab + 1}` : '')
  if (r.kind === 'sandbox') return `/sandbox/${r.ds}`
  return `/${r.slug}`
}

/** Current route from the address bar; `go` pushes a new history entry. Unknown paths resume the last visit. */
export function useRoute(lessons: Lesson[], datasets: string[]) {
  const resolve = () => {
    const r = parse(location.pathname, lessons, datasets)
      ?? parse(localStorage.getItem('last') ?? '', lessons, datasets)
      ?? { kind: 'lesson', index: 0, tab: -1 }
    const canonical = toPath(r, lessons)
    if (canonical !== location.pathname) history.replaceState(null, '', canonical + location.search)
    localStorage.setItem('last', canonical)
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
    localStorage.setItem('last', p)
    setRoute(r)
    document.querySelector('article')?.scrollTo(0, 0)
  }
  return [route, go] as const
}
