// Role tracks: the index, and one track's full curriculum (phases → units, each linked when live).
import { COURSES, TRACKS, unitLive, type Track, type Unit } from '../catalog'
import { LEVELS } from '../content'
import { useStore } from '../store'
import { Icon } from '../ui/Icon'

export function Tracks() {
  const { link } = useStore()
  return (
    <main className="page">
      <section className="page-head">
        <h1 className="display">Pick the job, not the subject.</h1>
        <p className="lede">Each track is a curriculum built from what entry-level job posts actually ask for, in the order you need it, ending in work experience you can show. Courses are shared between tracks, so nothing is learned twice.</p>
      </section>
      <div className="track-grid">{TRACKS.map((t) => <TrackCard key={t.slug} t={t} />)}</div>

      <section className="section">
        <div className="section-head"><h2>All courses</h2><p className="muted">The building blocks the tracks are made of.</p></div>
        <div className="course-list">
          {COURSES.map((c) => (
            <a key={c.slug} className="card course-row" {...link({ kind: 'course', course: c.slug })}>
              <Icon name={c.icon} size={18} />
              <span className="grow"><b>{c.title}</b><small className="muted">{c.tagline}</small></span>
              <span className={`badge ${c.status === 'live' ? 'badge-live' : ''}`}>{c.status === 'live' ? 'Open' : 'Soon'}</span>
            </a>
          ))}
        </div>
      </section>
    </main>
  )
}

export function TrackCard({ t }: { t: Track }) {
  const { link } = useStore()
  const units = t.phases.flatMap((p) => p.units)
  return (
    <article className={`card track ${t.status}`}>
      <div className="row between"><h3>{t.title}</h3>{t.status === 'live' ? <mark className="open">Open now</mark> : <span className="badge">Coming soon</span>}</div>
      <p className="muted">{t.pitch}</p>
      <ol className="phase-list">{t.phases.map((p) => <li key={p.title}>{p.title}</li>)}</ol>
      <p className="small muted">{t.weeks} weeks, about {t.hoursPerWeek} hours a week. {units.filter(unitLive).length} of {units.length} units open.</p>
      <a className="btn btn-secondary" {...link({ kind: 'track', slug: t.slug })}>See the curriculum</a>
    </article>
  )
}

const levelRange = (lv: number[]) => lv.map((i) => LEVELS[i]).join(', ')

function UnitRow({ u, n }: { u: Unit; n: string }) {
  const { link } = useStore()
  const course = COURSES.find((c) => c.slug === u.course)
  const live = unitLive(u)
  const to = u.sim ? link({ kind: 'sim', company: u.sim }) : course ? link({ kind: 'course', course: course.slug }) : null
  const topics = u.levels && course ? u.levels.flatMap((i) => course.syllabus[i]?.topics ?? []) : course?.syllabus.map((s) => s.title) ?? []
  return (
    <li className={`unit ${live ? 'live' : ''}`}>
      <span className="unit-num tnum">{n}</span>
      <div className="grow">
        <div className="row between gap-s">
          <h4>{to ? <a {...to}>{u.title}</a> : u.title}</h4>
          {live ? <mark className="open">{u.sim ? 'Job simulation' : 'Open now'}</mark> : <span className="soon-tag">Coming soon</span>}
        </div>
        <p className="muted small">{u.why}</p>
        {u.levels && <p className="small">Levels: {levelRange(u.levels)}</p>}
        {topics.length > 0 && <ul className="topics">{topics.map((x) => <li key={x}>{x}</li>)}</ul>}
      </div>
    </li>
  )
}

export function TrackPage({ slug }: { slug: string }) {
  const { link } = useStore()
  const t = TRACKS.find((x) => x.slug === slug)!
  const units = t.phases.flatMap((p) => p.units)
  const first = units.find(unitLive)
  const start = first?.sim ? link({ kind: 'sim', company: first.sim }) : first ? link({ kind: 'course', course: first.course! }) : null
  return (
    <main className="page">
      <section className="page-head">
        <a className="crumb" {...link({ kind: 'track' })}>All tracks</a>
        <h1 className="display">{t.title}</h1>
        <p className="lede">{t.pitch}</p>
        {t.status === 'live' && start && <a className="btn btn-primary btn-lg" {...start}>Start with {first!.title}</a>}
      </section>

      <dl className="title-block">
        <div><dt>Status</dt><dd>{t.status === 'live' ? <mark className="open">Open now</mark> : 'Coming soon'}</dd></div>
        <div><dt>Length</dt><dd>{t.weeks} weeks</dd></div>
        <div><dt>Effort</dt><dd>About {t.hoursPerWeek} hours a week</dd></div>
        <div><dt>Units</dt><dd>{units.filter(unitLive).length} of {units.length} open</dd></div>
        <div className="wide"><dt>Prepares you for</dt><dd>{t.jobs.join(', ')}</dd></div>
        <div className="wide"><dt>Capstone</dt><dd>{t.capstone}</dd></div>
      </dl>

      <section className="section narrow-col">
        <h2>By the end you can</h2>
        <ul className="checklist">{t.outcomes.map((o) => <li key={o}><Icon name="check" size={16} />{o}</li>)}</ul>
      </section>

      <section className="section">
        <div className="section-head"><h2>Curriculum</h2><p className="muted">Work through it in order. Each phase has one goal, and each unit says why it is there.</p></div>
        <ol className="phases">
          {t.phases.map((p, i) => (
            <li key={p.title} className="phase">
              <div className="phase-head"><span className="phase-num tnum" aria-hidden>{i + 1}</span><h3><span className="sr-only">Phase {i + 1}: </span>{p.title}</h3><p className="muted">{p.goal}</p></div>
              <ol className="units">{p.units.map((u, j) => <UnitRow key={u.title} u={u} n={`${i + 1}.${j + 1}`} />)}</ol>
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}
