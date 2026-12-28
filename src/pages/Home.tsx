import { LESSONS, isLessonDone, useStore } from '../store'
import { COURSES, TRACKS } from '../catalog'
import { TrackCard } from './Tracks'
import { CourseCard } from '../ui/CourseCard'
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

  const live = COURSES.filter((c) => c.status === 'live')
  const soon = COURSES.filter((c) => c.status === 'soon')
  return (
    <main>
      <section className="home-hero">
        <div className="home-hero-inner">
          <div className="hero-copy">
            {user && <p className="muted">{greeting()}, {displayName(user).split(' ')[0]}</p>}
            <h1 className="display">Learn from first principles. Work on real problems. Leave with proof.</h1>
            <p className="lede">Placements ask for experience you can't get without a job. Learn the logic behind each tool, work real tickets at simulated companies, and leave with a proof-of-work page for your resume.</p>
            <div className="row gap">
              <a className="btn btn-primary btn-lg" {...link({ kind: 'course', course: 'foundations' })}>Start learning free</a>
              <a className="btn btn-secondary btn-lg" {...link({ kind: 'jobs' })}>{simDone ? 'Back to your job' : 'Try a job simulation'}</a>
            </div>
          </div>
          <TicketPreview />
        </div>
      </section>

      <div className="page home-body">
        {(resume !== null || solved > 0) && (
          <section className="card continue">
            <ProgressRing value={pct} />
            <div className="grow">
              <p className="muted small">Continue where you left off, SQL level {l.level}: {LEVELS[l.level]}</p>
              <h2>{l.title}</h2>
              <p className="muted small">{solved} of {TOTAL_EXERCISES} exercises solved, {lessonsDone} of {LESSONS.length} lessons complete</p>
            </div>
            <a className="btn btn-primary" {...link({ kind: 'lesson', index: next, tab: -1 })}>Resume</a>
          </section>
        )}

        <section className="section">
          <div className="section-head"><h2>Courses open now</h2><p className="muted">Every lesson explains why the idea exists, shows it in a narrated video, and makes you reason with it.</p></div>
          <div className="course-grid">{live.map((c) => <CourseCard key={c.slug} c={c} />)}</div>
        </section>

        <section className="section">
          <div className="section-head row between"><div><h2>Job simulations</h2><p className="muted">Join a company, work vague tickets, catch the AI's mistakes, and put the result on your proof page.</p></div><a className="btn btn-secondary" {...link({ kind: 'jobs' })}>All simulations</a></div>
          <div className="sim-row">
            {SIMS.map((c) => (
              <a key={c.slug} className="sim-mini" {...link({ kind: 'sim', company: c.slug })}>
                <b>{c.name}</b><span className="muted small">{c.industry}. You join as {c.role}.</span>
                <span className="small">{c.tickets.length} tickets</span>
              </a>
            ))}
          </div>
        </section>

        {!user && supabase && (
          <section className="card signup-card">
            <div className="grow">
              <h2>Keep your progress everywhere</h2>
              <p className="muted">Create a free account with GitHub or Google. {done.length > 0 ? 'Your progress and closed tickets will be saved to it.' : 'It takes one click.'}</p>
            </div>
            <a className="btn btn-primary" {...link({ kind: 'signin' })} onClickCapture={() => sessionStorage.setItem('signup', '1')}>Sign up free</a>
            <a className="btn btn-secondary" {...link({ kind: 'signin' })}>Log in</a>
          </section>
        )}

        <section className="section">
          <div className="section-head"><h2>Pick the job you want</h2><p className="muted">Tracks are built around roles, not subjects. Each has its own curriculum. All three are open.</p></div>
          <div className="track-grid">{TRACKS.map((t) => <TrackCard key={t.slug} t={t} />)}</div>
        </section>

        <section className="section">
          <div className="section-head"><h2>How every lesson works</h2><p className="muted">AI can write the code. What it can't give you is judgement.</p></div>
          <ol className="method">
            {[
              ['Why it exists', 'The problem people had before this idea was invented.'],
              ['See it move', 'A short narrated video of the mechanism.'],
              ['Build intuition', 'Predict, choose between approaches, say why.'],
              ['The real job', 'A ticket where the concept is needed but never named.'],
              ['Review the AI', 'An AI answer with a costly flaw. Catch it.'],
              ['Leave with proof', 'Your work on a page recruiters can open.'],
            ].map(([t, d], i) => <li key={t}><span className="how-num tnum">{i + 1}</span><b>{t}</b><span className="muted small">{d}</span></li>)}
          </ol>
        </section>

        {soon.length > 0 && <section className="section">
          <div className="section-head"><h2>Coming next</h2></div>
          <div className="course-grid">{soon.slice(0, 8).map((c) => <CourseCard key={c.slug} c={c} />)}</div>
          <p><a {...link({ kind: 'track' })}>See all courses and tracks</a></p>
        </section>}
      </div>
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
