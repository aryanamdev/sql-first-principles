import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { parse } from 'yaml'
import { compile, type Frame, type VTable, type Val } from './compile'
import { Icon } from '../ui/Icon'

// How long a frame stays on screen: enough time to read its caption.
const frameMs = (f: Frame, speed: number) => Math.min(5200, Math.max(1500, 900 + f.caption.length * 38)) / speed

export function useFrames(source: string) {
  return useMemo(() => {
    try { return { frames: compile(parse(source)), error: null as string | null } } catch (e) { return { frames: [] as Frame[], error: (e as Error).message } }
  }, [source])
}

/** Inline explainer: a ```viz block inside lesson text, with compact step controls. */
export function Viz({ source }: { source: string }) {
  const { frames, error } = useFrames(source)
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return
    if (i >= frames.length - 1) { setPlaying(false); return }
    const t = setTimeout(() => setI(i + 1), frameMs(frames[i], 1))
    return () => clearTimeout(t)
  }, [playing, i, frames])

  if (error) return <div className="callout bad"><code>Diagram error: {error}</code></div>
  const last = frames.length - 1
  return (
    <figure className="viz">
      <Stage frame={frames[i]} />
      <figcaption aria-live="polite">{frames[i].caption}</figcaption>
      <div className="viz-controls">
        <button className="icon-btn" onClick={() => { setPlaying(false); setI(Math.max(0, i - 1)) }} disabled={i === 0} aria-label="Previous step"><Icon name="chevronLeft" /></button>
        <button className="btn btn-primary btn-sm" onClick={() => { if (i >= last) setI(0); setPlaying(!playing) }}>
          <Icon name={playing ? 'pause' : i >= last ? 'restart' : 'play'} size={15} /> {playing ? 'Pause' : i >= last ? 'Replay' : i === 0 ? 'Play' : 'Resume'}
        </button>
        <button className="icon-btn" onClick={() => { setPlaying(false); setI(Math.min(last, i + 1)) }} disabled={i >= last} aria-label="Next step"><Icon name="chevronRight" /></button>
        <div className="viz-track" aria-hidden>{frames.map((_, j) => <i key={j} className={j <= i ? 'on' : ''} onClick={() => { setPlaying(false); setI(j) }} />)}</div>
        <span className="tnum muted small">{i + 1}/{frames.length}</span>
      </div>
    </figure>
  )
}

/** Video-style player: plays every scene of a lesson back to back with subtitle captions and a timeline. */
export function Watch({ title, sources, before = [], after = [], onClose }: { title: string; sources: string[]; before?: Frame[]; after?: Frame[]; onClose: () => void }) {
  const scenes = useMemo(() => [before, ...sources.map((s) => { try { return compile(parse(s)) } catch { return [] } }), after].filter((f) => f.length), [sources, before, after])
  const flat = useMemo(() => scenes.flatMap((frames, s) => frames.map((f, k) => ({ f, s, k }))), [scenes])
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!playing || !flat.length) return
    if (i >= flat.length - 1) { setPlaying(false); return }
    const t = setTimeout(() => setI(i + 1), frameMs(flat[i].f, speed))
    return () => clearTimeout(t)
  }, [playing, i, flat, speed])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === ' ') { e.preventDefault(); setPlaying((p) => !p) }
      if (e.key === 'ArrowRight') setI((x) => Math.min(flat.length - 1, x + 1))
      if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1))
    }
    addEventListener('keydown', onKey)
    dialog.current?.focus()
    return () => removeEventListener('keydown', onKey)
  }, [onClose, flat.length])

  if (!flat.length) return null
  const cur = flat[i]
  const sceneStart = (s: number) => flat.findIndex((x) => x.s === s)
  const pct = (i / Math.max(1, flat.length - 1)) * 100

  return (
    <div className="watch-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="watch" role="dialog" aria-modal="true" aria-label={`Watch: ${title}`} tabIndex={-1} ref={dialog}>
        <div className="watch-head">
          <div><span className="eyebrow">Watch · scene {cur.s + 1} of {scenes.length}</span><h3>{title}</h3></div>
          <button className="icon-btn" onClick={onClose} aria-label="Close player"><Icon name="x" /></button>
        </div>
        <div className="watch-screen">
          <Stage frame={cur.f} />
          <p className="subtitle" aria-live="polite">{cur.f.caption}</p>
        </div>
        <div className="watch-bar">
          <button className="icon-btn" onClick={() => setI(sceneStart(Math.max(0, cur.s - (cur.k === 0 ? 1 : 0))))} aria-label="Previous scene"><Icon name="skipBack" /></button>
          <button className="icon-btn play" onClick={() => { if (i >= flat.length - 1) setI(0); setPlaying(!playing) }} aria-label={playing ? 'Pause' : 'Play'}>
            <Icon name={playing ? 'pause' : i >= flat.length - 1 ? 'restart' : 'play'} size={20} />
          </button>
          <button className="icon-btn" onClick={() => setI(cur.s < scenes.length - 1 ? sceneStart(cur.s + 1) : flat.length - 1)} aria-label="Next scene"><Icon name="skipForward" /></button>
          <div className="timeline" onPointerDown={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            setI(Math.round(((e.clientX - r.left) / r.width) * (flat.length - 1)))
          }}>
            <div className="timeline-fill" style={{ width: `${pct}%` }} />
            {scenes.slice(1).map((_, s) => <span key={s} className="timeline-mark" style={{ left: `${(sceneStart(s + 1) / Math.max(1, flat.length - 1)) * 100}%` }} />)}
          </div>
          <button className="btn btn-ghost btn-sm tnum" onClick={() => setSpeed(speed === 1 ? 1.5 : speed === 1.5 ? 0.75 : 1)} aria-label="Playback speed">{speed}×</button>
        </div>
      </div>
    </div>
  )
}

const show = (v: Val) => (v === null ? 'NULL' : String(v))

export function Stage({ frame }: { frame: Frame }) {
  if (frame.text) return (
    <div className="title-card" key={frame.text.title}>
      {frame.text.kicker && <span className="eyebrow">{frame.text.kicker}</span>}
      <h2>{frame.text.title}</h2>
      {frame.text.lines && <ul>{frame.text.lines.map((l, i) => <li key={i} style={{ animationDelay: `${i === frame.text!.lines!.length - 1 ? 0.15 : 0}s` }}>{l}</li>)}</ul>}
    </div>
  )
  return <div className="viz-stage">{frame.tables.map((t) => <VizTable key={t.title} t={t} />)}</div>
}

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
      <div className="viz-title"><Icon name="table" size={13} /> {t.title}</div>
      <table>
        <thead><tr>{t.cols.map((c) => <th key={c}>{c}</th>)}{tagged && <th />}</tr></thead>
        <tbody>
          {t.rows.map((r) => (
            <tr key={r.id} ref={(el) => { if (el) els.current.set(r.id, el); else els.current.delete(r.id) }}
                className={`s-${r.state ?? 'idle'}${r.group !== undefined ? ` g${r.group % 6}` : ''}`}>
              {r.cells.map((v, j) => <td key={j} className={v === null ? 'null' : typeof v === 'number' ? 'num' : ''}>{show(v)}</td>)}
              {tagged && <td className="tag">{r.tag && <span className={`pill ${r.tag.replace(/\W/g, '')}`}>{r.tag}</span>}</td>}
            </tr>
          ))}
          {t.rows.length === 0 && <tr><td colSpan={t.cols.length} className="muted">(empty)</td></tr>}
        </tbody>
      </table>
    </div>
  )
}
