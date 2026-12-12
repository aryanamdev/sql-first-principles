import { useEffect, useState, type ReactNode } from 'react'
import { marked } from 'marked'
import { Viz } from './viz/Viz'
import { LESSONS } from './store'

const html = (s: string) => ({ __html: marked.parse(s, { async: false }) })

/** Markdown with ```viz blocks rendered as animated diagrams. */
export function Markdown({ md }: { md: string }) {
  const parts = md.split(/```viz\n([\s\S]*?)```/)
  return (
    <>
      {parts.map((p, i) => (i % 2 ? <Viz key={i} source={p} /> : p.trim() && <div key={i} className="prose" dangerouslySetInnerHTML={html(p)} />))}
    </>
  )
}

export type Card = { title: string; body: ReactNode }

/** Split a lesson body into its "## Heading" sections. */
export const sections = (body: string): Card[] =>
  body.split(/^## /m).filter((s) => s.trim()).map((s) => {
    const [title, ...rest] = s.split('\n')
    return { title: title.trim(), body: <Markdown md={rest.join('\n')} /> }
  })

/** One short card at a time (Why → What → How → …), or everything at once. */
export function Steps({ id, cards, end }: { id: string; cards: Card[]; end: ReactNode }) {
  const [step, setStep] = useState(0)
  const [all, setAll] = useState(() => localStorage.getItem('allSections') === '1')
  useEffect(() => setStep(0), [id])
  useEffect(() => localStorage.setItem('allSections', all ? '1' : '0'), [all])
  const go = (n: number) => { setStep(n); document.querySelector('.lesson-scroll')?.scrollTo({ top: 0, behavior: 'smooth' }) }

  return (
    <>
      <div className="steps-bar">
        {!all && (
          <ol className="steps" aria-label="Lesson sections">
            {cards.map((c, i) => (
              <li key={c.title}>
                <button className={i === step ? 'on' : i < step ? 'past' : ''} aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}>
                  <b>{i < step ? '✓' : i + 1}</b><span>{c.title}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
        <label className="switch"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /><span /> Show all</label>
      </div>

      {all
        ? cards.map((c) => <section key={c.title} className="card-section"><h2>{c.title}</h2>{c.body}</section>)
        : <section key={cards[step].title} className="card-section fade"><h2>{cards[step].title}</h2>{cards[step].body}</section>}

      <div className="pager">
        {!all && step > 0 ? <button className="btn btn-ghost" onClick={() => go(step - 1)}>← {cards[step - 1].title}</button> : <span />}
        {!all && step < cards.length - 1 ? <button className="btn btn-primary" onClick={() => go(step + 1)}>Next: {cards[step + 1].title} →</button> : end}
      </div>
    </>
  )
}

/** All animated explainers in a lesson, in reading order. */
export const vizSources = (l: { body: string; gotcha: string }) => [...(l.body + '\n' + l.gotcha).matchAll(/```viz\n([\s\S]*?)```/g)].map((m) => m[1])

/** The course intro "video": one signature animation from each stage of the course. */
export function trailerSources() {
  const pick = ['0-04-a-query-is-a-question', '1-03-where', '2-02-group-by', '2-05-left-join', '3-03-window-functions', '4-06-concurrency']
  return pick.map((id) => LESSONS.find((l) => l.id === id)).filter((l) => l !== undefined).map((l) => vizSources(l)[0]).filter(Boolean)
}
