import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { parse } from 'yaml'
import { compile, type Frame, type VTable, type Val } from './compile'

const STEP_MS = 1700

/** An animated explainer: a ```viz block in lesson Markdown (YAML spec, see compile.ts). */
export function Viz({ source }: { source: string }) {
  const { frames, error } = useMemo(() => {
    try { return { frames: compile(parse(source)), error: null } } catch (e) { return { frames: [] as Frame[], error: (e as Error).message } }
  }, [source])
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    if (i >= frames.length - 1) { setPlaying(false); return }
    const t = setTimeout(() => setI(i + 1), STEP_MS)
    return () => clearTimeout(t)
  }, [playing, i, frames.length])

  if (error) return <div className="error"><code>Diagram error: {error}</code></div>
  const f = frames[i]
  const last = frames.length - 1
  const play = () => { if (i >= last) setI(0); setPlaying(!playing) }

  return (
    <figure className="viz">
      <div className="viz-stage">{f.tables.map((t) => <VizTable key={t.title} t={t} />)}</div>
      <figcaption aria-live="polite">{f.caption}</figcaption>
      <div className="viz-controls">
        <button className="ghost" onClick={() => { setPlaying(false); setI(0) }} disabled={i === 0} aria-label="Restart">⏮</button>
        <button className="ghost" onClick={() => { setPlaying(false); setI(Math.max(0, i - 1)) }} disabled={i === 0} aria-label="Previous step">◀</button>
        <button className="primary" onClick={play}>{playing ? '❚❚ Pause' : i >= last ? '↻ Replay' : i === 0 ? '▶ Play' : '▶ Resume'}</button>
        <button className="ghost" onClick={() => { setPlaying(false); setI(Math.min(last, i + 1)) }} disabled={i >= last} aria-label="Next step">▶</button>
        <span className="viz-dots" aria-hidden>{frames.map((_, j) => <i key={j} className={j === i ? 'on' : j < i ? 'past' : ''} onClick={() => { setPlaying(false); setI(j) }} />)}</span>
        <small className="muted">{i + 1} / {frames.length}</small>
      </div>
    </figure>
  )
}

const show = (v: Val) => (v === null ? 'NULL' : String(v))

function VizTable({ t }: { t: VTable }) {
  // FLIP: when a row changes position between frames (e.g. moving into a GROUP BY bucket), glide it there.
  const els = useRef(new Map<string, HTMLTableRowElement>())
  const tops = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    for (const [id, el] of els.current) {
      const top = el.offsetTop
      const prev = tops.current.get(id)
      if (!reduce && prev !== undefined && prev !== top) {
        el.style.transition = 'none'
        el.style.transform = `translateY(${prev - top}px)`
        requestAnimationFrame(() => { el.style.transition = ''; el.style.transform = '' })
      }
      tops.current.set(id, top)
    }
  })
  const tagged = t.rows.some((r) => r.tag)
  return (
    <div className="viz-table">
      <div className="viz-title">{t.title}</div>
      <table>
        <thead><tr>{t.cols.map((c) => <th key={c}>{c}</th>)}{tagged && <th />}</tr></thead>
        <tbody>
          {t.rows.map((r) => (
            <tr key={r.id} ref={(el) => { if (el) els.current.set(r.id, el); else els.current.delete(r.id) }}
                className={`s-${r.state ?? 'idle'}${r.group !== undefined ? ` g${r.group % 6}` : ''}`}>
              {r.cells.map((v, j) => <td key={j} className={v === null ? 'null' : ''}>{show(v)}</td>)}
              {tagged && <td className="tag">{r.tag && <span className={`pill ${r.tag.replace(/\W/g, '')}`}>{r.tag}</span>}</td>}
            </tr>
          ))}
          {t.rows.length === 0 && <tr><td colSpan={t.cols.length} className="muted">(empty)</td></tr>}
        </tbody>
      </table>
    </div>
  )
}
