import { useState } from 'react'
import { LESSONS, isLessonDone, useStore } from '../store'
import { COURSES } from '../catalog'
import { LEVELS } from '../content'
import { lastLesson } from '../route'
import { Icon } from '../ui/Icon'
import { displayName } from '../ui/TopBar'
import { Watch } from '../viz/Viz'
import { trailerSources } from '../Lesson'
import { supabase } from '../auth'

export const TOTAL_EXERCISES = LESSONS.reduce((n, l) => n + l.exercises.length, 0)

export function ProgressRing({ value, size = 64, stroke = 6, label }: { value: number; size?: number; stroke?: number; label?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r
  return (
    <svg className="ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? `${Math.round(value * 100)}% complete`}>
      <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="ring-track" />
      <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="ring-fill" strokeDasharray={c} strokeDashoffset={c * (1 - value)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="ring-text">{Math.round(value * 100)}%</text>
    </svg>
  )
}

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening' }

export function Home() {
  const { link, done, user } = useStore()
  const [watching, setWatching] = useState(false)
  const resume = lastLesson(LESSONS)
  const next = resume ?? 0
  const lessonsDone = LESSONS.filter((l) => isLessonDone(l, done)).length
  const pct = done.length / TOTAL_EXERCISES
  const l = LESSONS[next]

  return (
    <main className="page">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">{user ? `${greeting()}, ${displayName(user).split(' ')[0]}` : 'Interactive data courses'}</p>
          <h1 className="display">Learn data the way it actually works.</h1>
          <p className="lede">Every concept is built from first principles, animated step by step, and practised on a real Postgres database running in your browser. No setup, no slides, no copy-paste answers.</p>
          <div className="row gap">
            <a className="btn btn-primary btn-lg" {...link({ kind: 'lesson', index: next, tab: -1 })}>{resume === null ? 'Start the SQL course' : 'Continue learning'} <Icon name="arrowRight" size={16} /></a>
            <button className="btn btn-ghost btn-lg" onClick={() => setWatching(true)}><Icon name="play" size={16} /> Watch the 2-minute intro</button>
          </div>
        </div>
        <HeroVisual />
      </section>

      {(resume !== null || done.length > 0) && (
        <section className="card continue">
          <ProgressRing value={pct} />
          <div className="grow">
            <p className="eyebrow">Continue · Level {l.level} · {LEVELS[l.level]}</p>
            <h2>{l.title}</h2>
            <p className="muted">{done.length} of {TOTAL_EXERCISES} exercises solved · {lessonsDone} of {LESSONS.length} lessons complete</p>
          </div>
          <a className="btn btn-primary" {...link({ kind: 'lesson', index: next, tab: -1 })}>Resume <Icon name="arrowRight" size={16} /></a>
        </section>
      )}

      {!user && supabase && (
        <section className="card signup-card">
          <div className="grow">
            <h2>Keep your progress everywhere</h2>
            <p className="muted">Create a free account with GitHub or Google. {done.length > 0 ? `Your ${done.length} solved exercise${done.length === 1 ? '' : 's'} will be saved to it.` : 'It takes one click.'}</p>
          </div>
          <a className="btn btn-primary" {...link({ kind: 'signin' })} onClickCapture={() => sessionStorage.setItem('signup', '1')}>Sign up free</a>
          <a className="btn btn-ghost" {...link({ kind: 'signin' })}>Log in</a>
        </section>
      )}

      <section className="section">
        <div className="section-head"><h2>Courses</h2><p className="muted">SQL is live. More courses are on the way, built the same way.</p></div>
        <div className="course-grid">
          {COURSES.map((c) => (
            <article key={c.slug} className={`course-card ${c.status}`} style={{ '--hue': c.hue } as React.CSSProperties}>
              <div className="course-art" aria-hidden><Icon name={c.icon} size={30} /><CourseArt seed={c.hue} /></div>
              <div className="course-body">
                <div className="row between">
                  <span className={`badge ${c.status === 'live' ? 'badge-live' : ''}`}>{c.status === 'live' ? 'Available now' : 'Coming soon'}</span>
                  {c.status === 'live' && <span className="muted small tnum">{LESSONS.length} lessons · {TOTAL_EXERCISES} exercises</span>}
                </div>
                <h3>{c.title}</h3>
                <p className="muted">{c.tagline}</p>
                {c.status === 'live' ? (
                  <>
                    <div className="bar" aria-label={`${Math.round(pct * 100)}% complete`}><i style={{ width: `${pct * 100}%` }} /></div>
                    <a className="btn btn-secondary" {...link({ kind: 'course', course: c.slug })}>{done.length ? 'View progress' : 'View course'} <Icon name="arrowRight" size={16} /></a>
                  </>
                ) : (
                  <span className="soon-note"><Icon name="lock" size={15} /> In production · we'll announce it here</span>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section how">
        <div className="section-head"><h2>How every lesson works</h2></div>
        <ol className="how-grid">
          {[
            ['film', 'Watch it move', 'A short animation shows what the database does, row by row.'],
            ['target', 'Predict, then run', 'Guess the result before you see it. That is where intuition comes from.'],
            ['terminal', 'Practise on real data', 'Stakeholder-style requests, graded by comparing results, with hints.'],
            ['bookmark', 'Keep the notes', 'Key ideas, gotchas and copy-ready patterns, collected for revision.'],
          ].map(([icon, t, d], i) => (
            <li key={t} className="how-step"><span className="how-num">{i + 1}</span><Icon name={icon as 'film'} size={22} /><h3>{t}</h3><p className="muted">{d}</p></li>
          ))}
        </ol>
      </section>

      {watching && <Watch title="SQL from First Principles · intro" sources={trailerSources()} onClose={() => setWatching(false)} />}
    </main>
  )
}

// A quiet, deterministic pattern of "rows" for course card art (no stock imagery).
function CourseArt({ seed }: { seed: number }) {
  const rows = Array.from({ length: 6 }, (_, i) => 30 + ((seed * (i + 3) * 7) % 55))
  return <span className="course-lines">{rows.map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}</span>
}

// The hero's live-looking mini query: rows filter in and out on a loop.
function HeroVisual() {
  return (
    <div className="hero-visual" aria-hidden>
      <div className="hv-editor">
        <span className="hv-dots"><i /><i /><i /></span>
        <code><b>SELECT</b> city, <b>count</b>(*)<br /><b>FROM</b> orders<br /><b>WHERE</b> status = <s>'delivered'</s><br /><b>GROUP BY</b> city;</code>
      </div>
      <div className="hv-table">
        {['Mumbai', 'Delhi', 'Pune', 'Bangalore', 'Chennai'].map((c, i) => (
          <div key={c} className="hv-row" style={{ animationDelay: `${i * 0.35}s` }}><span>{c}</span><span className="tnum">{[212, 188, 96, 171, 74][i]}</span><i style={{ width: `${[85, 75, 38, 68, 30][i]}%` }} /></div>
        ))}
      </div>
    </div>
  )
}
