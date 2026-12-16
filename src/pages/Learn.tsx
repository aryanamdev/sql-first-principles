// Concept courses: the course overview (modules → lessons) and the reading lesson page.
import { useEffect, useState } from 'react'
import { marked } from 'marked'
import { COURSES, TRACKS, type Course } from '../catalog'
import { LEARN, readDone, readKey, thinkKey } from '../learn'
import { useStore } from '../store'
import { Icon } from '../ui/Icon'
import { Think } from './Think'
import { Watch } from '../viz/Viz'
import { conceptIntro, outroFrames } from '../narration'

const md = (s: string) => ({ __html: marked.parse(s, { async: false }) })

export function ConceptCourse({ course }: { course: Course }) {
  const { link, done } = useStore()
  const lessons = LEARN[course.slug]
  const finished = lessons.filter((l) => readDone(l, done)).length
  const next = lessons.find((l) => !readDone(l, done)) ?? lessons[0]
  const challenges = lessons.reduce((n, l) => n + (l.reasoning?.length ?? 0), 0)
  const tracks = TRACKS.filter((t) => t.phases.some((p) => p.units.some((u) => u.course === course.slug)))
  return (
    <main className="page">
      <section className="page-head">
        <a className="crumb" {...link({ kind: 'track' })}>All tracks</a>
        <h1 className="display">{course.title}</h1>
        <p className="lede">{course.tagline}</p>
        <a className="btn btn-primary btn-lg" {...link({ kind: 'read', course: course.slug, lesson: next.id })}>{finished ? 'Continue' : 'Start the first lesson'}</a>
      </section>

      <dl className="title-block">
        <div><dt>Modules</dt><dd>{course.syllabus.length}</dd></div>
        <div><dt>Lessons</dt><dd>{lessons.length}</dd></div>
        <div><dt>Reasoning challenges</dt><dd>{challenges}</dd></div>
        <div><dt>Your progress</dt><dd>{finished} of {lessons.length} lessons</dd></div>
        <div className="wide"><dt>Why it exists</dt><dd>{course.why}</dd></div>
        <div className="wide"><dt>Part of</dt><dd>{tracks.map((t, i) => <span key={t.slug}>{i > 0 && ', '}<a {...link({ kind: 'track', slug: t.slug })}>{t.title}</a></span>)}</dd></div>
      </dl>

      <section className="section">
        <div className="section-head"><h2>Modules</h2><p className="muted">In order. Each lesson explains why the idea exists, what it is and how it works, then asks you to reason with it.</p></div>
        <ol className="phases">
          {course.syllabus.map((m, i) => {
            const ls = lessons.filter((l) => l.module === i)
            return (
              <li key={m.title} className="phase">
                <div className="phase-head"><span className="phase-num tnum" aria-hidden>{i + 1}</span><h3><span className="sr-only">Module {i + 1}: </span>{m.title}</h3><p className="muted small">{m.topics.join(', ')}</p></div>
                <ol className="units">
                  {ls.map((l) => {
                    const ok = readDone(l, done)
                    return (
                      <li key={l.id} className={`unit live ${ok ? 'done' : ''}`}>
                        <span className="unit-num">{ok ? <Icon name="check" size={16} className="ok" /> : <span className="dot" aria-hidden />}</span>
                        <div className="grow">
                          <h4><a {...link({ kind: 'read', course: course.slug, lesson: l.id })}>{l.title}</a></h4>
                          <p className="muted small">{l.minutes ?? 8} min read{l.reasoning?.length ? `, ${l.reasoning.length} reasoning challenge${l.reasoning.length > 1 ? 's' : ''}` : ''}</p>
                        </div>
                      </li>
                    )
                  })}
                  {ls.length === 0 && <li className="unit"><p className="muted small">Lessons for this module are being written.</p></li>}
                </ol>
              </li>
            )
          })}
        </ol>
      </section>
    </main>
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
  const beats = v ? 1 + v.why.length + (v.how?.length ?? 0) + (v.recap?.length ?? 0) : 0

  return (
    <main className="page read">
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
            <span><b>Watch this lesson</b><small>{beats} narrated scenes, about {Math.max(1, Math.round(beats * 0.25))} min</small></span>
          </button>
        )}
        <div className="prose" dangerouslySetInnerHTML={md(l.body)} />
        {l.gotcha && <aside className="callout warn"><h4>Gotcha</h4><div className="prose" dangerouslySetInnerHTML={md(l.gotcha)} /></aside>}
        <aside className="callout key"><h4>Key ideas</h4><ul>{l.keyidea.map((k) => <li key={k} dangerouslySetInnerHTML={{ __html: marked.parseInline(k, { async: false }) as string }} />)}</ul></aside>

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
      {watching && <Watch title={l.title} sources={[]} before={conceptIntro(l, course.title, l.module, course.syllabus[l.module]?.title ?? '')} after={outroFrames(l)} onClose={() => setWatching(false)} />}
    </main>
  )
}
