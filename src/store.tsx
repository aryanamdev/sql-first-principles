// App-wide state shared by every page: navigation, progress (synced when signed in), the signed-in user.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { loadLessons, type Lesson } from './content'
import { DATASETS } from './datasets'
import { toPath, useRoute, type Route } from './route'
import { saveProgress, syncProgress, useUser } from './auth'
import { ownedProducts } from './payments'

export const LESSONS = loadLessons(import.meta.glob('/content/**/*.md', { query: '?raw', import: 'default', eager: true }))

// Let ctrl/cmd/middle-click open a new tab as usual.
export const plainClick = (e: React.MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey

type Store = {
  route: Route
  go: (r: Route) => void
  link: (r: Route) => { href: string; onClick: (e: React.MouseEvent) => void }
  done: string[]
  markDone: (key: string) => void
  user: User | null
  syncing: boolean
  owned: string[] // products paid for
  refreshOwned: () => Promise<void>
  dark: boolean
  setDark: (d: boolean) => void
}

const Ctx = createContext<Store>(null as unknown as Store)
export const useStore = () => useContext(Ctx)

function useStored<T>(key: string, init: T) {
  const [v, setV] = useState<T>(() => {
    const s = localStorage.getItem(key)
    return s === null ? init : JSON.parse(s)
  })
  useEffect(() => localStorage.setItem(key, JSON.stringify(v)), [key, v])
  return [v, setV] as const
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [route, go] = useRoute(LESSONS, Object.keys(DATASETS))
  const [done, setDone] = useStored<string[]>('done', [])
  const [dark, setDark] = useStored('dark', matchMedia('(prefers-color-scheme: dark)').matches)
  const user = useUser()
  const [syncing, setSyncing] = useState(false)
  const [owned, setOwned] = useState<string[]>([])
  const refreshOwned = useCallback(async () => { setOwned(user ? await ownedProducts().catch(() => []) : []) }, [user])
  useEffect(() => { void refreshOwned() }, [refreshOwned])

  useEffect(() => document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light'), [dark])

  // On sign-in: merge this browser's progress with the account's (both directions).
  useEffect(() => {
    if (!user) return
    setSyncing(true)
    syncProgress(JSON.parse(localStorage.getItem('done') ?? '[]'))
      .then(setDone, (e) => console.warn('progress sync failed', e))
      .finally(() => setSyncing(false))
  }, [user, setDone])

  const markDone = useCallback((k: string) => {
    setDone((d) => (d.includes(k) ? d : [...d, k]))
    if (user) saveProgress([k]).catch((e) => console.warn('progress save failed', e))
  }, [user, setDone])

  const link = (r: Route) => ({ href: toPath(r, LESSONS), onClick: (e: React.MouseEvent) => { if (plainClick(e)) { e.preventDefault(); go(r) } } })

  return <Ctx.Provider value={{ route, go, link, done, markDone, user, syncing, owned, refreshOwned, dark, setDark }}>{children}</Ctx.Provider>
}

/** Progress helpers. */
export const lessonProgress = (l: Lesson, done: string[]) => l.exercises.filter((_, i) => done.includes(`${l.id}#${i}`)).length
export const isLessonDone = (l: Lesson, done: string[]) => lessonProgress(l, done) === l.exercises.length
