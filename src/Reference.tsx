import { useEffect, useRef } from 'react'
import { marked } from 'marked'
import { LEVELS, type Lesson } from './content'
import cheatsheet from './reference/cheatsheet.md?raw'
import patterns from './reference/patterns.md?raw'
import privacy from './reference/privacy.md?raw'

export const PAGES = [
  { slug: 'notes', icon: '📒', title: 'Notes', blurb: 'Every lesson\'s key ideas, by level. Made for revision.' },
  { slug: 'cheat-sheet', icon: '🧾', title: 'Cheat sheet', blurb: 'Syntax on one printable page.' },
  { slug: 'gotchas', icon: '⚠️', title: 'Gotchas', blurb: 'Every trap from the course, in one place.' },
  { slug: 'patterns', icon: '🧩', title: 'Patterns', blurb: 'Reusable query templates, each with when to use it and when not to.' },
  { slug: 'privacy', icon: '🔒', title: 'Privacy', blurb: 'What we store if you sign in, and how to delete it.', hidden: true },
] as const

// Let ctrl/cmd/middle-click open a new tab as usual.
export const plainClick = (e: React.MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey

const md = (s: string) => ({ __html: marked.parse(s, { async: false }) })
const mdInline = (s: string) => ({ __html: marked.parseInline(s, { async: false }) })
// Pattern/cheat-sheet blocks start with "-- dataset: x" so tests can run them; readers don't need that line.
const stripDatasetTags = (s: string) => s.replace(/^-- dataset: \w+\n/gm, '')

export function Reference({ page, lessons, open }: { page: string; lessons: Lesson[]; open: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const meta = PAGES.find((p) => p.slug === page)!

  // Copy buttons on every code block.
  useEffect(() => {
    ref.current?.querySelectorAll('pre').forEach((pre) => {
      if (pre.querySelector('.copy')) return
      const b = document.createElement('button')
      b.className = 'copy ghost'
      b.textContent = 'Copy'
      b.onclick = () => {
        navigator.clipboard.writeText(pre.querySelector('code')?.textContent ?? '')
        b.textContent = 'Copied'
        setTimeout(() => (b.textContent = 'Copy'), 1200)
      }
      pre.prepend(b)
    })
  }, [page])

  const byLevel = LEVELS.map((name, lv) => ({ name, lv, ls: lessons.map((l, i) => [l, i] as const).filter(([l]) => l.level === lv) })).filter((g) => g.ls.length)

  return (
    <div ref={ref} className="reference">
      <p className="eyebrow">Reference</p>
      <h1>{meta.icon} {meta.title}</h1>
      <p className="muted">{meta.blurb} <button className="ghost" onClick={() => print()}>Print</button></p>

      {page === 'notes' && byLevel.map((g) => (
        <section key={g.lv}>
          <h2>Level {g.lv} · {g.name}</h2>
          {g.ls.map(([l, i]) => (
            <div key={l.id} className="note">
              <h3><a href={`/lesson/${l.id}`} onClick={(e) => { if (plainClick(e)) { e.preventDefault(); open(i) } }}>{l.title}</a></h3>
              <ul>{l.keyidea.map((k, j) => <li key={j} dangerouslySetInnerHTML={mdInline(k)} />)}</ul>
            </div>
          ))}
        </section>
      ))}

      {page === 'gotchas' && byLevel.map((g) => (
        <section key={g.lv}>
          <h2>Level {g.lv} · {g.name}</h2>
          {g.ls.filter(([l]) => !l.capstone).map(([l, i]) => (
            <div key={l.id} className="note">
              <h3><a href={`/lesson/${l.id}`} onClick={(e) => { if (plainClick(e)) { e.preventDefault(); open(i) } }}>{l.title}</a></h3>
              <div className="prose" dangerouslySetInnerHTML={md(l.gotcha)} />
            </div>
          ))}
        </section>
      ))}

      {page === 'cheat-sheet' && <div className="prose cheatsheet" dangerouslySetInnerHTML={md(stripDatasetTags(cheatsheet))} />}
      {page === 'privacy' && <div className="prose" dangerouslySetInnerHTML={md(privacy)} />}
      {page === 'patterns' && <div className="prose" dangerouslySetInnerHTML={md(stripDatasetTags(patterns))} />}
    </div>
  )
}
