import { useState } from 'react'
import { LESSONS, isLessonDone, lessonProgress, useStore } from '../store'
import { COURSES, TRACKS, minutes } from '../catalog'
import { LEARN } from '../learn'
import { ConceptCourse } from './Learn'
import { Landing } from '../ui/Landing'
import { LEVELS } from '../content'
import { DATASETS } from '../datasets'
import { lastLesson } from '../route'
import { Icon } from '../ui/Icon'
import { Watch } from '../viz/Viz'
import { trailerSources, vizSources } from '../Lesson'
import { PAGES } from '../Reference'
import { TOTAL_EXERCISES, exercisesDone } from './Home'

export function Course({ slug }: { slug: string }) {
  const { link, done } = useStore()
  const course = COURSES.find((c) => c.slug === slug)
  const resume = lastLesson(LESSONS)
  const [watching, setWatching] = useState(false)

  if (!course) return <main className="page"><h1 className="display">Course not found</h1><a className="btn btn-primary" {...link({ kind: 'home' })}>Back home</a></main>
  if (LEARN[course.slug]) return <ConceptCourse course={course} />
  const tracks = TRACKS.filter((t) => t.phases.some((p) => p.units.some((u) => u.course === course.slug)))
  const crumb = <><a {...link({ kind: 'track' })}>Courses</a> <Icon name="chevronRight" size={12} /> {course.title}</>
  const trackList = tracks.length > 0 && <><h4>Part of these tracks</h4><ul className="includes">{tracks.map((t) => <li key={t.slug}><Icon name="target" size={15} /><a {...link({ kind: 'track', slug: t.slug })}>{t.title}</a></li>)}</ul></>

  if (course.status === 'soon') return (
    <Landing
      course={course} crumb={crumb}
      facts={[`${course.syllabus.length} modules planned`, 'Coming soon']}
      learn={course.syllabus.flatMap((m) => m.topics).slice(0, 10)}
      sections={course.syllabus.map((m, i) => ({ title: `${i + 1}. ${m.title}`, meta: `${m.topics.length} topics`, items: m.topics.map((t) => ({ title: t })) }))}
      side={<>
        <span className="btn btn-primary btn-lg wide" aria-disabled>Coming soon</span>
        <p className="small muted center">Same format as every open course: why it exists, a narrated video, reasoning challenges, and practice.</p>
        {trackList}
        <a className="btn btn-secondary wide" {...link({ kind: 'course', course: 'foundations' })}>Start with Foundations meanwhile</a>
      </>}
    />
  )

  const hours = Math.round(LESSONS.reduce((n, l) => n + minutes(l.exercises.length), 0) / 60)
  const lessonsComplete = LESSONS.filter((l) => isLessonDone(l, done)).length
  const sections = LEVELS.map((name, lv) => {
    const ls = LESSONS.map((l, i) => [l, i] as const).filter(([l]) => l.level === lv)
    return {
      title: `Level ${lv}: ${name}`,
      meta: `${ls.length} lessons · ${ls.reduce((n, [l]) => n + minutes(l.exercises.length), 0)} min`,
      items: ls.map(([l, i]) => ({ title: l.title, done: isLessonDone(l, done), icon: vizSources(l).length ? 'play' as const : 'book' as const, meta: `${lessonProgress(l, done)}/${l.exercises.length} exercises · ${minutes(l.exercises.length)} min`, href: link({ kind: 'lesson', index: i, tab: -1 }) })),
    }
  })

  return (
    <>
      <Landing
        course={course} crumb={crumb}
        facts={[`${LESSONS.length} lessons`, `${TOTAL_EXERCISES} graded exercises`, `${LESSONS.reduce((n, l) => n + (l.reasoning?.length ?? 0), 0)} reasoning challenges`, `about ${hours} hours`]}
        learn={course.outcomes ?? []}
        sections={sections}
        side={<>
          <a className="btn btn-primary btn-lg wide" {...link({ kind: 'lesson', index: resume ?? 0, tab: -1 })}>{resume === null ? 'Start course' : 'Continue learning'}</a>
          <button className="btn btn-secondary wide" onClick={() => setWatching(true)}><Icon name="play" size={16} /> Watch the course intro</button>
          {exercisesDone(done) > 0 && <div className="side-progress"><div className="bar"><i style={{ width: `${(exercisesDone(done) / TOTAL_EXERCISES) * 100}%` }} /></div><span className="small">{exercisesDone(done)} of {TOTAL_EXERCISES} exercises, {lessonsComplete} lessons complete</span></div>}
          <h4>This course includes</h4>
          <ul className="includes">
            <li><Icon name="play" size={15} /> Narrated videos for every lesson</li>
            <li><Icon name="code" size={15} /> {TOTAL_EXERCISES} exercises graded in your browser</li>
            <li><Icon name="database" size={15} /> {Object.keys(DATASETS).length} real-world datasets</li>
            <li><Icon name="book" size={15} /> Notes, cheat sheet and patterns</li>
          </ul>
          {trackList}
        </>}
      >
        <section className="landing-section">
          <h2>Practise on real, messy data</h2>
          <ul className="datasets">
            {Object.entries(DATASETS).map(([k, d]) => (
              <li key={k}><Icon name="database" size={16} /><div><b>{d.name}</b><span className="muted small">{d.about.split(':')[0]}</span></div></li>
            ))}
          </ul>
        </section>
        <section className="landing-section">
          <h2>Revision material</h2>
          <div className="ref-grid">
            {PAGES.filter((p) => !('hidden' in p)).map((p) => (
              <a key={p.slug} className="ref-card" {...link({ kind: 'page', slug: p.slug })}><b>{p.title}</b><span className="muted small">{p.blurb}</span></a>
            ))}
          </div>
        </section>
      </Landing>
      {watching && <Watch title={`${course.title}: intro`} sources={trailerSources()} onClose={() => setWatching(false)} />}
    </>
  )
}
