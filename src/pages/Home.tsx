import { LESSONS, isLessonDone, useStore } from '../store'
import { COURSES, TRACKS } from '../catalog'
import { LEARN } from '../learn'
import { TrackCard } from './Tracks'
import { SIMS, ticketDone } from '../sims'
import { LEVELS } from '../content'
import { lastLesson } from '../route'
import { Icon } from '../ui/Icon'
import { displayName } from '../ui/TopBar'
import { supabase } from '../auth'

/** Exercise progress only (job-simulation stages are tracked in the same list). */
export const exercisesDone = (done: string[]) => done.filter((k) => !k.startsWith('sim/') && !k.startsWith('learn/')).length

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
        <p className="eyebrow">{user ? `${greeting()}, ${displayName(user).split(' ')[0]}` : 'For final-year students'}</p>
        <h1 className="display hero-title">Learn from first principles. Work on real problems. Leave with proof.</h1>
        <div className="hero-row">
          <div className="hero-copy">
            <p className="lede">Placements ask for experience you can't get without a job. Learn the logic behind each tool, work real tickets at a simulated company, and leave with a proof-of-work page for your resume.</p>
            <div className="row gap">
              <a className="btn btn-primary btn-lg" {...link({ kind: 'sim', company: SIMS[0].slug })}>{simDone ? 'Back to your job' : 'Start your first job simulation'}</a>
              <a className="btn btn-ghost btn-lg" {...link({ kind: 'track', slug: 'data-analyst' })}>See the curriculum</a>
            </div>
          </div>
          <TicketPreview />
        </div>
      </section>

      <div className="ticker" aria-hidden>
        <div className="ticker-track">
          {[0, 1].flatMap((k) => ['System Design', 'SQL', 'Engineering Foundations', 'Caching', 'Queues', 'Window functions', 'Fetchly tickets', 'Paywise tickets', 'Sharding', 'First principles', 'Idempotency', 'Proof of work'].map((t) => <span key={k + t}>{t}</span>))}
        </div>
      </div>

      {(resume !== null || solved > 0) && (
        <section className="card continue">
          <ProgressRing value={pct} />
          <div className="grow">
            <p className="eyebrow">Continue where you left off, level {l.level}: {LEVELS[l.level]}</p>
            <h2>{l.title}</h2>
            <p className="muted">{solved} of {TOTAL_EXERCISES} exercises solved, {lessonsDone} of {LESSONS.length} lessons complete</p>
          </div>
          <a className="btn btn-primary" {...link({ kind: 'lesson', index: next, tab: -1 })}>Resume</a>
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
        <div className="section-head"><h2>Start learning</h2><p className="muted">Three courses are open, each with narrated videos and reasoning challenges. Start from the base, or jump to what you need.</p></div>
        <div className="course-feature">
          {(['foundations', 'sql', 'system-design'] as const).map((slug) => {
            const c = COURSES.find((x) => x.slug === slug)!
            const n = slug === 'sql' ? LESSONS.length : LEARN[slug]?.length ?? 0
            return (
              <a key={slug} className={`card feature f-${slug}`} {...link({ kind: 'course', course: slug })}>
                <span className="feature-count">{n} lessons</span>
                <h3>{c.title}</h3>
                <p>{c.tagline}</p>
                <span className="btn btn-secondary">{slug === 'foundations' ? 'Start from the base' : 'Open the course'}</span>
              </a>
            )
          })}
        </div>
      </section>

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
        <div className="section-head"><h2>Pick the job you want</h2><p className="muted">Tracks are built around roles, not subjects. Each has its own curriculum. Data Analyst is open now.</p></div>
        <div className="track-grid">
          {TRACKS.map((t) => <TrackCard key={t.slug} t={t} />)}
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
      <div className="row gap-s"><span className="avatar avatar-initial">VS</span><span><b>{t.from.name}</b><br /><small className="muted">{t.from.role}, {SIMS[0].name}</small></span></div>
      <p className="message">{t.brief.trim()}</p>
      <ol className="mini-stages">{['Frame it', 'Query it', 'Review the AI', 'Write the memo'].map((s, i) => <li key={s} className={i === 0 ? 'on' : ''}>{s}</li>)}</ol>
    </div>
  )
}
