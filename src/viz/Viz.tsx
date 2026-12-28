import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { parse } from 'yaml'
import { compile, type Frame, type VTable, type Val } from './compile'
import { Icon } from '../ui/Icon'
import { canSpeak, narratorName, preload, speak, stopSpeaking } from './voice'
import { narrationLine } from '../narration'
import { startMusic, stopMusic } from './music'

// How long a frame stays on screen: enough time to read its caption.
const frameMs = (f: Frame, speed: number) => (f.say === '' ? 1800 : f.caption === f.say ? 900 + f.caption.length * 60 : Math.min(5200, Math.max(1500, 900 + f.caption.length * 38))) / speed

/** Lecture lines are several sentences long: show the one being spoken, not the whole script. */
function subtitleAt(f: Frame, progress: number) {
  if (f.caption !== f.say) return f.caption // a diagram's caption: always shown in full
  const parts = f.caption.match(/[^.?!]+(?:[.?!]+["')]*(?=\s|$)|$|[.?!])+\s*/g) ?? [f.caption]
  let left = progress * f.caption.length
  return (parts.find((p) => (left -= p.length) < 0) ?? parts[parts.length - 1]).trim()
}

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

/** Video-style player: narrated scenes with subtitles, a timeline and pause-and-answer checkpoints. */
export function Watch({ title, sources, before = [], after = [], checkpoint, onClose }: {
  title: string; sources: string[]; before?: Frame[]; after?: Frame[]
  checkpoint?: { prompt: string; render: () => React.ReactNode } // shown (and narrated) before `after`, waits for the learner
  onClose: () => void
}) {
  const scenes = useMemo(() => {
    const cp: Frame[] = checkpoint ? [{ caption: checkpoint.prompt, tables: [], checkpoint: true }] : []
    return [before, ...sources.map((s) => { try { return compile(parse(s)) } catch { return [] } }), cp, after].filter((f) => f.length)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sources])
  const flat = useMemo(() => scenes.flatMap((frames, s) => frames.map((f, k) => ({ f, s, k }))), [scenes])
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [voiceOn, setVoiceOn] = useState(() => canSpeak() && localStorage.getItem('voice') !== '0')
  const [subs, setSubs] = useState(() => localStorage.getItem('subs') !== '0')
  const [progress, setProgress] = useState(0) // 0..1 through the current line
  const dialog = useRef<HTMLDivElement>(null)
  const last = flat.length - 1
  const [narrator, setNarrator] = useState<string | null | undefined>(undefined)
  useEffect(() => { narratorName().then(setNarrator) }, [])

  useEffect(() => localStorage.setItem('voice', voiceOn ? '1' : '0'), [voiceOn])
  useEffect(() => localStorage.setItem('subs', subs ? '1' : '0'), [subs])
  const [musicOn, setMusicOn] = useState(() => localStorage.getItem('music') !== '0')
  useEffect(() => {
    localStorage.setItem('music', musicOn ? '1' : '0')
    if (musicOn && playing) startMusic(); else stopMusic()
  }, [musicOn, playing])
  useEffect(() => () => stopMusic(), [])

  // Advance: after the narration finishes (voice on) or after reading time (voice off). Checkpoints wait for the learner.
  useEffect(() => {
    if (!flat.length) return
    const f = flat[i].f
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let tick: ReturnType<typeof setInterval> | undefined
    const next = () => { if (alive && playing && !f.checkpoint) { if (i < last) setI(i + 1); else setPlaying(false) } }
    const line = narrationLine(f)
    if (voiceOn && playing && line) {
      speak(line, speed, (p) => { if (alive) setProgress(p) }).then(() => { if (alive) timer = setTimeout(next, (f.say === f.caption ? 700 : 450) / speed) })
      if (flat[i + 1]) void preload(narrationLine(flat[i + 1].f))
    } else if (playing) {
      stopSpeaking()
      const ms = frameMs(f, speed), t0 = Date.now()
      tick = setInterval(() => setProgress(Math.min(1, (Date.now() - t0) / ms)), 250)
      timer = setTimeout(next, ms)
    } else stopSpeaking()
    return () => { alive = false; clearTimeout(timer); clearInterval(tick) }
  }, [i, playing, voiceOn, speed, flat, last])
  useEffect(() => setProgress(0), [i])
  useEffect(() => () => stopSpeaking(), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea')) return
      if (e.key === 'Escape') onClose()
      if (e.key === ' ') { e.preventDefault(); setPlaying((p) => !p) }
      if (e.key === 'ArrowRight') setI((x) => Math.min(last, x + 1))
      if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1))
    }
    addEventListener('keydown', onKey)
    dialog.current?.focus()
    return () => removeEventListener('keydown', onKey)
  }, [onClose, last])

  if (!flat.length) return null
  const cur = flat[i]
  const sceneStart = (s: number) => flat.findIndex((x) => x.s === s)
  const pct = (i / Math.max(1, last)) * 100
  const close = () => { stopSpeaking(); stopMusic(); onClose() }

  return (
    <div className="watch-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) close() }}>
      <div className="watch" role="dialog" aria-modal="true" aria-label={`Watch: ${title}`} tabIndex={-1} ref={dialog}>
        <div className="watch-head">
          <div>
            <span className="eyebrow">Scene {cur.s + 1} of {scenes.length}</span><h3>{title}</h3>
            {voiceOn && narrator !== undefined && <small className="narrator">{narrator === 'recorded' ? 'Narrated, with background music. Turn either off below.' : narrator ? `Narrated by ${narrator}` : 'No voice available in this browser, showing captions only'}</small>}
          </div>
          <button className="icon-btn" onClick={close} aria-label="Close player"><Icon name="x" /></button>
        </div>
        <div className="watch-screen">
          {cur.f.checkpoint && checkpoint ? (
            <div className="checkpoint">
              <span className="eyebrow">Your turn</span>
              {checkpoint.render()}
              <button className="btn btn-primary" onClick={() => { setPlaying(true); setI(Math.min(last, i + 1)) }}>Continue the video</button>
            </div>
          ) : (
            <>
              <Stage frame={cur.f} progress={progress} />
              <p className="subtitle">{subs || cur.f.say !== cur.f.caption ? subtitleAt(cur.f, progress) : ''}</p>
            </>
          )}
        </div>
        <div className="watch-bar">
          <button className="icon-btn" onClick={() => setI(sceneStart(Math.max(0, cur.s - (cur.k === 0 ? 1 : 0))))} aria-label="Previous scene"><Icon name="skipBack" /></button>
          <button className="icon-btn play" onClick={() => { if (i >= last) setI(0); setPlaying(!playing) }} aria-label={playing ? 'Pause' : 'Play'}>
            <Icon name={playing ? 'pause' : i >= last ? 'restart' : 'play'} size={20} />
          </button>
          <button className="icon-btn" onClick={() => setI(cur.s < scenes.length - 1 ? sceneStart(cur.s + 1) : last)} aria-label="Next scene"><Icon name="skipForward" /></button>
          <div className="timeline" onPointerDown={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            setI(Math.round(((e.clientX - r.left) / r.width) * last))
          }}>
            <div className="timeline-fill" style={{ width: `${pct}%` }} />
            {scenes.slice(1).map((_, s) => <span key={s} className="timeline-mark" style={{ left: `${(sceneStart(s + 1) / Math.max(1, last)) * 100}%` }} />)}
          </div>
          {canSpeak() && (
            <button className={`icon-btn ${voiceOn ? 'on' : ''}`} onClick={() => setVoiceOn(!voiceOn)} aria-pressed={voiceOn} aria-label={voiceOn ? 'Mute narration' : 'Turn narration on'} title={voiceOn ? 'Narration on' : 'Narration off'}>
              <Icon name={voiceOn ? 'volume' : 'mute'} />
            </button>
          )}
          <button className={`icon-btn cc ${subs ? 'on' : ''}`} onClick={() => setSubs(!subs)} aria-pressed={subs} aria-label={subs ? 'Turn subtitles off' : 'Turn subtitles on'} title={subs ? 'Subtitles on' : 'Subtitles off'}>CC</button>
          <button className={`icon-btn ${musicOn ? 'on' : ''}`} onClick={() => setMusicOn(!musicOn)} aria-pressed={musicOn} aria-label={musicOn ? 'Turn background music off' : 'Turn background music on'} title={musicOn ? 'Music on' : 'Music off'}>
            <Icon name="music" />
          </button>
          <button className="btn btn-ghost btn-sm tnum" onClick={() => setSpeed(speed === 1 ? 1.25 : speed === 1.25 ? 0.85 : 1)} aria-label="Playback speed">{speed}×</button>
        </div>
      </div>
    </div>
  )
}

const show = (v: Val) => (v === null ? 'NULL' : String(v))

export function Stage({ frame, progress = 1 }: { frame: Frame; progress?: number }) {
  if (frame.text) return (
    <div className="title-card" key={frame.text.title}>
      {frame.text.kicker && <span className="eyebrow">{frame.text.kicker}</span>}
      <h2>{frame.text.title}</h2>
      {frame.text.code && <pre className="card-code"><code>{frame.text.code.trim()}</code></pre>}
      {frame.text.lines && <ul>{frame.text.lines.map((l, i) => <li key={i} className={frame.text!.reveal && progress < (i + 0.4) / (frame.text!.lines!.length + 0.6) ? 'wait' : ''}>{l}</li>)}</ul>}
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
