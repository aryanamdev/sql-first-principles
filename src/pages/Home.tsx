import { LESSONS, isLessonDone, useStore } from '../store'
import { TRACKS } from '../catalog'
import { SIMS, ticketDone } from '../sims'
import { LEVELS } from '../content'
import { lastLesson } from '../route'
import { Icon } from '../ui/Icon'
import { displayName } from '../ui/TopBar'
import { supabase } from '../auth'

/** Exercise progress only (job-simulation stages are tracked in the same list). */
export const exercisesDone = (done: string[]) => done.filter((k) => !k.startsWith('sim/')).length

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
  const resume = lastLesson(LESSONS)
  const next = resume ?? 0
  const lessonsDone = LESSONS.filter((l) => isLessonDone(l, done)).length
  const solved = exercisesDone(done)
  const pct = solved / TOTAL_EXERCISES
  const l = LESSONS[next]
  const simDone = SIMS[0].tickets.filter((t) => ticketDone(SIMS[0].slug, t.id, done)).length

  return (
    <main className="page">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">{user ? `${greeting()}, ${displayName(user).split(' ')[0]}` : 'For final-year students'}</p>
          <h1 className="display">Learn from first principles. Work on real problems. Leave with proof.</h1>
          <p className="lede">Placements ask for experience you can't get without a job. Here you learn the logic behind each tool, then join a company as an analyst: vague requests, messy data, an AI that is sometimes confidently wrong, and a memo at the end. Every ticket you close goes on a proof-of-work page for your resume.</p>
          <div className="row gap">
            <a className="btn btn-primary btn-lg" {...link({ kind: 'sim', company: SIMS[0].slug })}>{simDone ? 'Back to your job' : 'Start your first job simulation'} <Icon name="arrowRight" size={16} /></a>
            <a className="btn btn-ghost btn-lg" {...link({ kind: 'lesson', index: next, tab: -1 })}>{resume === null ? 'Learn SQL first' : 'Continue learning SQL'}</a>
          </div>
        </div>
        <TicketPreview />
      </section>

      {(resume !== null || solved > 0) && (
        <section className="card continue">
          <ProgressRing value={pct} />
          <div className="grow">
            <p className="eyebrow">Continue · Level {l.level} · {LEVELS[l.level]}</p>
            <h2>{l.title}</h2>
            <p className="muted">{solved} of {TOTAL_EXERCISES} exercises solved · {lessonsDone} of {LESSONS.length} lessons complete</p>
          </div>
          <a className="btn btn-primary" {...link({ kind: 'lesson', index: next, tab: -1 })}>Resume <Icon name="arrowRight" size={16} /></a>
        </section>
      )}

      {!user && supabase && (
        <section className="card signup-card">
          <div className="grow">
            <h2>Keep your progress everywhere</h2>
            <p className="muted">Create a free account with GitHub or Google. {done.length > 0 ? 'Your progress and closed tickets will be saved to it.' : 'It takes one click.'}</p>
          </div>
          <a className="btn btn-primary" {...link({ kind: 'signin' })} onClickCapture={() => sessionStorage.setItem('signup', '1')}>Sign up free</a>
          <a className="btn btn-ghost" {...link({ kind: 'signin' })}>Log in</a>
        </section>
      )}

      <section className="section">
        <div className="section-head"><h2>The method</h2><p className="muted">AI can write the query. What it can't give you is judgement. Every module goes through the same six steps.</p></div>
        <ol className="method">
          {[
            ['Why it exists', 'The problem people had before this idea was invented.'],
            ['See it move', 'A short narrated animation of the mechanism, row by row.'],
            ['Build intuition', 'Predict before you run. Choose between approaches and say why.'],
            ['The real job', 'A stakeholder ticket where the concept is needed but never named.'],
            ['Review the AI', 'An AI-written answer with a costly flaw. Catch it before it ships.'],
            ['Leave with proof', 'Your memo, query and catches on a page recruiters can open.'],
          ].map(([t, d], i) => <li key={t}><span className="how-num tnum">{i + 1}</span><b>{t}</b><span className="muted small">{d}</span></li>)}
        </ol>
      </section>

      <section className="section">
        <div className="section-head"><h2>Pick the job you want</h2><p className="muted">Tracks are built around roles, not subjects. Data Analyst is open now.</p></div>
        <div className="track-grid">
          {TRACKS.map((t) => (
            <article key={t.slug} className={`card track ${t.status}`}>
              <div className="row between"><h3>{t.title}</h3><span className={`badge ${t.status === 'live' ? 'badge-live' : ''}`}>{t.status === 'live' ? 'Open' : 'Coming soon'}</span></div>
              <p className="muted">{t.pitch}</p>
              <ul className="modules">
                {t.modules.map((m) => {
                  const to = m.sim ? link({ kind: 'sim', company: m.sim }) : m.course ? link({ kind: 'course', course: m.course }) : null
                  return <li key={m.title} className={to ? 'live' : ''}>{to ? <a {...to}>{m.title}</a> : <span>{m.title}</span>}{!to && <small className="muted">soon</small>}</li>
                })}
              </ul>
            </article>
          ))}
        </div>
      </section>

    </main>
  )
}

// The hero: what a ticket looks like.
function TicketPreview() {
  const t = SIMS[0].tickets[0]
  return (
    <div className="card ticket-preview" aria-hidden>
      <div className="row gap-s"><span className="avatar avatar-initial">VS</span><span><b>{t.from.name}</b><br /><small className="muted">{t.from.role} · {SIMS[0].name}</small></span></div>
      <p className="message">{t.brief.trim()}</p>
      <ol className="mini-stages">{['Frame it', 'Query it', 'Review the AI', 'Write the memo'].map((s, i) => <li key={s} className={i === 0 ? 'on' : ''}>{s}</li>)}</ol>
    </div>
  )
}
