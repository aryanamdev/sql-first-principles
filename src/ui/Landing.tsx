// Course landing layout: dark banner, sticky side card, "What you'll learn" and a course-content accordion.
import { useState, type ReactNode } from 'react'
import type { Course } from '../catalog'
import { Icon } from './Icon'
import { Thumb } from './CourseCard'

export type Item = { title: string; meta?: string; done?: boolean; href?: { href: string; onClick: (e: React.MouseEvent) => void }; icon?: 'play' | 'book' | 'bolt' }
export type Section = { title: string; meta?: string; items: Item[] }

export function Landing({ course, crumb, facts, side, learn, sections, children }: {
  course: Course
  crumb: ReactNode
  facts: string[]
  side: ReactNode // the side card's actions and lists, under the thumbnail
  learn: string[]
  sections: Section[]
  children?: ReactNode
}) {
  return (
    <main className="landing">
      <section className="banner">
        <div className="banner-inner">
          <div className="banner-copy">
            <div className="banner-crumb">{crumb}</div>
            <h1>{course.title}</h1>
            <p className="banner-sub">{course.tagline}</p>
            <ul className="banner-facts">{facts.map((f) => <li key={f}>{f}</li>)}</ul>
          </div>
        </div>
      </section>
      <div className="landing-body">
        <div className="landing-main">
          {learn.length > 0 && (
            <section className="learn-box">
              <h2>What you'll learn</h2>
              <ul>{learn.map((x) => <li key={x}><Icon name="check" size={16} />{x}</li>)}</ul>
            </section>
          )}
          <CourseContent sections={sections} />
          <section className="landing-section">
            <h2>Why this course exists</h2>
            <p>{course.why}</p>
          </section>
          {children}
        </div>
        <aside className="side-card">
          <Thumb c={course} big />
          <div className="side-body">{side}</div>
        </aside>
      </div>
    </main>
  )
}

export function CourseContent({ sections, title = 'Course content' }: { sections: Section[]; title?: string }) {
  const [open, setOpen] = useState<number[]>([0])
  const all = open.length === sections.length
  const total = sections.reduce((n, s) => n + s.items.length, 0)
  return (
    <section className="landing-section">
      <h2>{title}</h2>
      <div className="content-meta row between">
        <span className="small">{sections.length} sections · {total} lessons</span>
        <button className="link-btn small" onClick={() => setOpen(all ? [] : sections.map((_, i) => i))}>{all ? 'Collapse all sections' : 'Expand all sections'}</button>
      </div>
      <div className="accordion">
        {sections.map((s, i) => {
          const isOpen = open.includes(i)
          return (
            <div key={s.title} className={`acc ${isOpen ? 'open' : ''}`}>
              <button className="acc-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? open.filter((x) => x !== i) : [...open, i])}>
                <Icon name="chevronDown" size={16} className="chev" />
                <b className="grow">{s.title}</b>
                <span className="small muted">{s.meta ?? `${s.items.length} lessons`}</span>
              </button>
              {isOpen && (
                <ul className="acc-items">
                  {s.items.map((it) => (
                    <li key={it.title}>
                      {it.done ? <Icon name="check" size={15} className="ok" /> : <Icon name={it.icon ?? 'book'} size={15} className="muted" />}
                      {it.href ? <a {...it.href}>{it.title}</a> : <span>{it.title}</span>}
                      {it.meta && <span className="small muted acc-meta">{it.meta}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
