import { useEffect, useRef } from 'react'
import { marked } from 'marked'
import { LEVELS, type Lesson } from './content'
import cheatsheet from './reference/cheatsheet.md?raw'
import patterns from './reference/patterns.md?raw'
import privacy from './reference/privacy.md?raw'
import guide from '../docs/learner-guide.md?raw'
import colleges from '../docs/colleges.md?raw'
import terms from '../docs/legal/terms.md?raw'
import refunds from '../docs/legal/refunds.md?raw'
import contact from '../docs/legal/contact.md?raw'

// Business details for the legal pages come from env, so the repo holds no personal data.
const env = import.meta.env
const email = env.VITE_CONTACT_EMAIL as string | undefined
const fill = (s: string) => s.replace(/^# .*\n/, '')
  .replace(/\{\{BUSINESS_NAME\}\}/g, (env.VITE_BUSINESS_NAME as string | undefined) ?? 'First Principles')
  .replace(/\{\{CONTACT_LINE\}\}/g, email ? `Email: [${email}](mailto:${email})` : 'Open an issue at [github.com/aryanamdev/sql-first-principles](https://github.com/aryanamdev/sql-first-principles/issues).')
  .replace(/\{\{ADDRESS_LINE\}\}/g, (env.VITE_BUSINESS_ADDRESS as string | undefined) ?? '')

export const PAGES = [
  { slug: 'notes', title: 'Notes', blurb: 'Every lesson\'s key ideas, by level. Made for revision.' },
  { slug: 'cheat-sheet', title: 'Cheat sheet', blurb: 'Syntax on one printable page.' },
  { slug: 'gotchas', title: 'Gotchas', blurb: 'Every trap from the course, in one place.' },
  { slug: 'patterns', title: 'Patterns', blurb: 'Reusable query templates, each with when to use it and when not to.' },
  { slug: 'guide', title: 'How it works', blurb: 'The method, job simulations, proof of work, and FAQ.' },
  { slug: 'colleges', title: 'For colleges', blurb: 'Placement cells: a free 2-week pilot for one batch.' },
  { slug: 'terms', title: 'Terms of use', blurb: 'The rules for using the site and buying passes.', hidden: true },
  { slug: 'refunds', title: 'Refund policy', blurb: 'Full refund within 7 days.', hidden: true },
  { slug: 'contact', title: 'Contact', blurb: 'How to reach us.', hidden: true },
  { slug: 'privacy', title: 'Privacy', blurb: 'What we store if you sign in, and how to delete it.', hidden: true },
] as const

import { plainClick } from './store'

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
      b.className = 'copy btn btn-ghost btn-sm'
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
      <h1 className="display">{meta.title}</h1>
      <p className="muted">{meta.blurb} <button className="btn btn-ghost btn-sm" onClick={() => print()}>Print</button></p>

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
      {page === 'guide' && <div className="prose" dangerouslySetInnerHTML={md(guide.replace(/^# .*\n/, ''))} />}
      {page === 'terms' && <div className="prose" dangerouslySetInnerHTML={md(fill(terms))} />}
      {page === 'refunds' && <div className="prose" dangerouslySetInnerHTML={md(fill(refunds))} />}
      {page === 'contact' && <div className="prose" dangerouslySetInnerHTML={md(fill(contact))} />}
      {page === 'colleges' && <div className="prose" dangerouslySetInnerHTML={md(colleges.replace(/^# .*\n/, ''))} />}
      {page === 'patterns' && <div className="prose" dangerouslySetInnerHTML={md(stripDatasetTags(patterns))} />}
    </div>
  )
}
