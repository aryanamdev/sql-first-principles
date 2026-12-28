// Concept courses: the course overview (modules → lessons) and the reading lesson page.
import { useEffect, useState } from 'react'
import { marked } from 'marked'
import { COURSES, TRACKS, type Course } from '../catalog'
import { LEARN, codeKey, labKey, readDone, readKey, thinkKey } from '../learn'
import { segments } from '../practice'
import { CodeExercise, GuessBox, PromptLab } from './Practice'
import { useStore } from '../store'
import { Icon } from '../ui/Icon'
import { Think } from './Think'
import { Watch } from '../viz/Viz'
import { Landing } from '../ui/Landing'
import { conceptIntro, outroFrames, videoMinutes } from '../narration'

const md = (s: string) => ({ __html: marked.parse(s, { async: false }) })

export function ConceptCourse({ course }: { course: Course }) {
  const { link, done } = useStore()
  const lessons = LEARN[course.slug]
  const finished = lessons.filter((l) => readDone(l, done)).length
  const next = lessons.find((l) => !readDone(l, done)) ?? lessons[0]
  const challenges = lessons.reduce((n, l) => n + (l.reasoning?.length ?? 0), 0)
  const videos = lessons.filter((l) => l.video).length
  const builds = lessons.reduce((n, l) => n + (l.code?.length ?? 0), 0)
  const labs = lessons.reduce((n, l) => n + (l.labs?.length ?? 0), 0)
  const mins = lessons.reduce((n, l) => n + (l.minutes ?? 8), 0)
  const tracks = TRACKS.filter((t) => t.phases.some((p) => p.units.some((u) => u.course === course.slug)))
  const sections = course.syllabus.map((m, i) => {
    const ls = lessons.filter((l) => l.module === i)
    return {
      title: `${i + 1}. ${m.title}`,
      meta: `${ls.length} ${ls.length === 1 ? 'lesson' : 'lessons'} · ${ls.reduce((n, l) => n + (l.minutes ?? 8), 0)} min`,
      items: ls.map((l) => ({ title: l.title, done: readDone(l, done), icon: l.video ? 'play' as const : 'book' as const, meta: `${l.minutes ?? 8} min`, href: link({ kind: 'read', course: course.slug, lesson: l.id }) })),
    }
  })
  return (
    <Landing
      course={course}
      crumb={<><a {...link({ kind: 'track' })}>Courses</a> <Icon name="chevronRight" size={12} /> {course.title}</>}
      facts={[`${lessons.length} ${lessons.length === 1 ? 'lesson' : 'lessons'}`, `${Math.round(mins / 60 * 10) / 10} hours of reading`, `${videos} narrated videos`, `${challenges} reasoning challenges`, ...(builds ? [`${builds} coding exercises`] : []), ...(labs ? [`${labs} prompt labs`] : [])]}
      learn={course.syllabus.flatMap((m) => m.topics).slice(0, 10)}
      sections={sections}
      side={<>
        <a className="btn btn-primary btn-lg wide" {...link({ kind: 'read', course: course.slug, lesson: next.id })}>{finished ? 'Continue learning' : 'Start course'}</a>
        <p className="small muted center">Free. No sign-up needed to start.</p>
        {finished > 0 && <div className="side-progress"><div className="bar"><i style={{ width: `${(finished / lessons.length) * 100}%` }} /></div><span className="small">{finished} of {lessons.length} lessons complete</span></div>}
        <h4>This course includes</h4>
        <ul className="includes">
          <li><Icon name="play" size={15} /> {videos} narrated videos</li>
          <li><Icon name="book" size={15} /> {lessons.length} written lessons</li>
          <li><Icon name="bolt" size={15} /> {challenges} reasoning challenges</li>
          {builds > 0 && <li><Icon name="code" size={15} /> {builds} Python exercises that run in your browser</li>}
          {labs > 0 && <li><Icon name="terminal" size={15} /> {labs} prompt labs</li>}
          <li><Icon name="check" size={15} /> Progress saved on every device</li>
        </ul>
        {tracks.length > 0 && <><h4>Part of these tracks</h4><ul className="includes">{tracks.map((t) => <li key={t.slug}><Icon name="target" size={15} /><a {...link({ kind: 'track', slug: t.slug })}>{t.title}</a></li>)}</ul></>}
      </>}
    />
  )
}

export function ReadPage({ course: slug, lesson: id }: { course: string; lesson: string }) {
  const { link, done, markDone } = useStore()
  const course = COURSES.find((c) => c.slug === slug)!
  const lessons = LEARN[slug]
  const i = lessons.findIndex((l) => l.id === id)
  const l = lessons[i]
  const prev = lessons[i - 1], next = lessons[i + 1]
  useEffect(() => { document.title = `${l.title} | ${course.title} | Day Zero` }, [l, course])
  const read = done.includes(readKey(l))
  const [watching, setWatching] = useState(false)
  const v = l.video
  const beats = v ? v.why.length + (v.how?.length ?? 0) + (v.recap?.length ?? 0) : 0
  const videoMins = v ? videoMinutes([...conceptIntro(l, course.title, l.module), ...outroFrames(l)]) : 0

  return (
    <main className="page read read-layout">
      <div className="read-main">
      <nav className="crumbs" aria-label="Breadcrumb">
        <a {...link({ kind: 'course', course: slug })}>{course.title}</a>
        <Icon name="chevronRight" size={14} />
        <span>Module {l.module + 1}: {course.syllabus[l.module]?.title}</span>
      </nav>
      <article className="read-body">
        <h1 className="display">{l.title}</h1>
        <p className="muted">Lesson {i + 1} of {lessons.length}, about {l.minutes ?? 8} minutes</p>
        {v && (
          <button className="watch-cta" onClick={() => setWatching(true)}>
            <span className="watch-cta-icon"><Icon name="play" size={18} /></span>
            <span><b>Watch this lesson</b><small>{beats} narrated scenes, about {videoMins} min</small></span>
          </button>
        )}
        {segments(l.body).map((s, n) => (typeof s === 'string' ? <div key={n} className="prose" dangerouslySetInnerHTML={md(s)} /> : <GuessBox key={n} g={s} />))}
        {l.gotcha && <aside className="callout warn"><h4>Gotcha</h4><div className="prose" dangerouslySetInnerHTML={md(l.gotcha)} /></aside>}
        <aside className="callout key"><h4>Key ideas</h4><ul>{l.keyidea.map((k) => <li key={k} dangerouslySetInnerHTML={{ __html: marked.parseInline(k, { async: false }) as string }} />)}</ul></aside>

        {(l.labs ?? []).map((x, n) => <PromptLab key={n} lab={x} id={labKey(l, n)} solved={done.includes(labKey(l, n))} onSolved={() => markDone(labKey(l, n))} />)}
        {(l.code ?? []).map((x, n) => <CodeExercise key={n} ex={x} id={codeKey(l, n)} solved={done.includes(codeKey(l, n))} onSolved={() => markDone(codeKey(l, n))} />)}

        {(l.reasoning ?? []).map((r, n) => (
          <section key={n} className="read-think">
            <h2>Think it through{l.reasoning!.length > 1 ? ` (${n + 1} of ${l.reasoning!.length})` : ''}</h2>
            <Think r={r} ds="ecommerce" solved={done.includes(thinkKey(l, n))} onSolved={() => markDone(thinkKey(l, n))} />
          </section>
        ))}

        <div className="read-foot">
          {read ? <span className="ok row gap-s"><Icon name="check" size={16} /> Marked as read</span>
            : <button className="btn btn-secondary" onClick={() => markDone(readKey(l))}>Mark as read</button>}
          <div className="row gap-s">
            {prev && <a className="btn btn-ghost" {...link({ kind: 'read', course: slug, lesson: prev.id })}>Previous</a>}
            {next ? <a className="btn btn-primary" {...link({ kind: 'read', course: slug, lesson: next.id })} onClickCapture={() => !read && markDone(readKey(l))}>Next: {next.title}</a>
              : <a className="btn btn-primary" {...link({ kind: 'course', course: slug })} onClickCapture={() => !read && markDone(readKey(l))}>Back to the course</a>}
          </div>
        </div>
      </article>
      </div>
      <aside className="read-side" aria-label="Course content">
        <div className="read-side-head"><b>Course content</b><span className="small muted">{lessons.filter((x) => readDone(x, done)).length} of {lessons.length} done</span></div>
        {course.syllabus.map((m, mi) => (
          <div key={m.title} className="side-section">
            <p className="side-section-title">Section {mi + 1}: {m.title}</p>
            <ol>
              {lessons.filter((x) => x.module === mi).map((x) => (
                <li key={x.id} className={x.id === l.id ? 'current' : ''}>
                  <a {...link({ kind: 'read', course: slug, lesson: x.id })} aria-current={x.id === l.id ? 'page' : undefined}>
                    <span className={`side-check ${readDone(x, done) ? 'on' : ''}`} aria-label={readDone(x, done) ? 'Complete' : 'Not complete'}>{readDone(x, done) && <Icon name="check" size={12} />}</span>
                    <span className="grow">{x.title}<small className="muted">{x.video ? 'Video and reading' : 'Reading'}, {x.minutes ?? 8} min</small></span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </aside>
      {watching && <Watch title={l.title} sources={[]} before={conceptIntro(l, course.title, l.module)} after={outroFrames(l)} onClose={() => setWatching(false)} />}
    </main>
  )
}
