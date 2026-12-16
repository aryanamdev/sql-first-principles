import { useState } from 'react'
import { LESSONS, isLessonDone, lessonProgress, useStore } from '../store'
import { COURSES, TRACKS, minutes } from '../catalog'
import { LEARN } from '../learn'
import { ConceptCourse } from './Learn'
import { LEVELS } from '../content'
import { DATASETS } from '../datasets'
import { lastLesson } from '../route'
import { Icon } from '../ui/Icon'
import { Watch } from '../viz/Viz'
import { trailerSources, vizSources } from '../Lesson'
import { PAGES } from '../Reference'
import { ProgressRing, TOTAL_EXERCISES, exercisesDone } from './Home'

const LEVEL_BLURB = [
  'What a database is, tables and keys, and how a query is a question.',
  'SELECT, WHERE, NULL logic, sorting, text and date functions.',
  'Aggregates, GROUP BY, every kind of JOIN, subqueries, CASE, UNION.',
  'CTEs, recursion, window functions, time buckets, pivots, streaks.',
  'Schema design, constraints, writes, transactions, indexes, JSONB, views.',
  'Real analytics case studies, optimisation and interview problems.',
]

export function Course({ slug }: { slug: string }) {
  const { link, done } = useStore()
  const course = COURSES.find((c) => c.slug === slug)
  const resume = lastLesson(LESSONS)
  const currentLevel = LESSONS[resume ?? 0].level
  const [open, setOpen] = useState<number[]>([currentLevel])
  const [watching, setWatching] = useState(false)

  if (!course) return <main className="page"><h1 className="display">Course not found</h1><a className="btn btn-primary" {...link({ kind: 'home' })}>Back home</a></main>
  if (LEARN[course.slug]) return <ConceptCourse course={course} />
  if (course.status === 'soon') return (
    <main className="page">
      <section className="page-head">
        <a className="crumb" {...link({ kind: 'track' })}>All tracks</a>
        <p className="eyebrow">Coming soon</p>
        <h1 className="display">{course.title}</h1>
        <p className="lede">{course.tagline}</p>
        <p><b>Why it exists.</b> <span className="muted">{course.why}</span></p>
      </section>
      <section className="section two-col">
        <div>
          <h2>Syllabus</h2>
          <ol className="syllabus">{course.syllabus.map((s) => <li key={s.title}><b>{s.title}</b><ul className="topics">{s.topics.map((x) => <li key={x}>{x}</li>)}</ul></li>)}</ol>
        </div>
        <div>
          <h2>Part of these tracks</h2>
          <ul className="plain-list">{TRACKS.filter((t) => t.phases.some((p) => p.units.some((u) => u.course === course.slug))).map((t) => (
            <li key={t.slug}><a {...link({ kind: 'track', slug: t.slug })}>{t.title}</a></li>
          ))}</ul>
          <p className="muted small">Every course uses the same format: why the idea exists, a narrated animation, prediction checks, practice, and a review-the-AI challenge.</p>
        </div>
      </section>
    </main>
  )

  const hours = Math.round(LESSONS.reduce((n, l) => n + minutes(l.exercises.length), 0) / 60)
  const pct = exercisesDone(done) / TOTAL_EXERCISES
  const toggle = (lv: number) => setOpen(open.includes(lv) ? open.filter((x) => x !== lv) : [...open, lv])

  return (
    <main className="page">
      <section className="course-hero">
        <div>
          <a className="crumb" {...link({ kind: 'home' })}>Home</a>
          <h1 className="display">{course.title}</h1>
          <p className="lede">{course.tagline}</p>
          <ul className="stats">
            <li><b className="tnum">{LEVELS.length}</b> levels</li>
            <li><b className="tnum">{LESSONS.length}</b> lessons</li>
            <li><b className="tnum">{TOTAL_EXERCISES}</b> exercises</li>
            <li><b className="tnum">{LESSONS.reduce((n, l) => n + (l.reasoning?.length ?? 0), 0)}</b> reasoning challenges</li>
            <li><b className="tnum">{Object.keys(DATASETS).length}</b> real datasets</li>
            <li><b className="tnum">~{hours}h</b> of practice</li>
          </ul>
          <div className="row gap">
            <a className="btn btn-primary btn-lg" {...link({ kind: 'lesson', index: resume ?? 0, tab: -1 })}>{resume === null ? 'Start lesson 1' : 'Continue'}</a>
            <button className="btn btn-ghost btn-lg" onClick={() => setWatching(true)}><Icon name="play" size={16} /> Watch the intro</button>
          </div>
        </div>
        <aside className="card progress-card">
          <ProgressRing value={pct} size={96} stroke={8} />
          <div><b className="tnum">{exercisesDone(done)}</b> / {TOTAL_EXERCISES} exercises</div>
          <div className="muted small">{LESSONS.filter((l) => isLessonDone(l, done)).length} lessons complete</div>
        </aside>
      </section>

      <section className="section two-col">
        <div>
          <h2>What you'll be able to do</h2>
          <ul className="checklist">{course.outcomes!.map((o) => <li key={o}><Icon name="check" size={16} />{o}</li>)}</ul>
        </div>
        <div>
          <h2>Practise on real, messy data</h2>
          <ul className="datasets">
            {Object.entries(DATASETS).map(([k, d]) => (
              <li key={k}><Icon name="database" size={16} /><div><b>{d.name}</b><span className="muted small">{d.about.split(':')[0]}</span></div></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="section-head"><h2>Curriculum</h2><p className="muted">Each lesson: a short animation, the idea in small steps, a prediction, then graded practice.</p></div>
        <div className="levels">
          {LEVELS.map((name, lv) => {
            const ls = LESSONS.map((l, i) => [l, i] as const).filter(([l]) => l.level === lv)
            const finished = ls.filter(([l]) => isLessonDone(l, done)).length
            const isOpen = open.includes(lv)
            return (
              <div key={lv} className={`level ${isOpen ? 'open' : ''}`}>
                <button className="level-head" aria-expanded={isOpen} onClick={() => toggle(lv)}>
                  <span className="level-num">{lv}</span>
                  <span className="grow"><b>{name}</b><span className="muted small">{LEVEL_BLURB[lv]}</span></span>
                  <span className="muted small tnum">{finished}/{ls.length}</span>
                  <Icon name="chevronDown" className="chev" />
                </button>
                {isOpen && (
                  <ol className="lesson-list">
                    {ls.map(([l, i]) => {
                      const n = lessonProgress(l, done), total = l.exercises.length
                      const state = n === total ? 'done' : n > 0 ? 'started' : 'todo'
                      return (
                        <li key={l.id}>
                          <a className={`lesson-row ${state}`} {...link({ kind: 'lesson', index: i, tab: -1 })}>
                            <span className="status-dot" aria-label={state === 'done' ? 'Complete' : state === 'started' ? 'In progress' : 'Not started'}>{state === 'done' && <Icon name="check" size={13} />}</span>
                            <span className="grow">{l.title}{l.capstone && <span className="badge small-badge">Capstone</span>}</span>
                            {vizSources(l).length > 0 && <Icon name="film" size={15} className="muted" title="Animated explainer" />}
                            {(l.reasoning?.length ?? 0) > 0 && <Icon name="bolt" size={15} className="muted" title="Reasoning challenge" />}
                            <span className="muted small tnum">{n}/{total}, {minutes(total)} min</span>
                          </a>
                        </li>
                      )
                    })}
                  </ol>
                )}
              </div>
            )
          })}
        </div>
      </section>

      <section className="section">
        <div className="section-head"><h2>Revision material</h2></div>
        <div className="ref-grid">
          {PAGES.filter((p) => !('hidden' in p)).map((p) => (
            <a key={p.slug} className="ref-card" {...link({ kind: 'page', slug: p.slug })}><b>{p.title}</b><span className="muted small">{p.blurb}</span></a>
          ))}
        </div>
      </section>

      {watching && <Watch title={`${course.title} · intro`} sources={trailerSources()} onClose={() => setWatching(false)} />}
    </main>
  )
}
