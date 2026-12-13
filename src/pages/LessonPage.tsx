import { useEffect, useMemo, useRef, useState } from 'react'
import { marked } from 'marked'
import type { Result } from '../engine/db'
import { compare, diffRows, type Grade } from '../engine/grade'
import { pg, STOPPED } from '../engine/pg'
import { explainError } from '../engine/errors'
import { LEVELS, type Lesson, type Predict } from '../content'
import { Editor } from '../Editor'
import { DATASETS } from '../datasets'
import { LESSONS, isLessonDone, lessonProgress, useStore } from '../store'
import { Markdown, sections, Steps, vizSources } from '../Lesson'
import { RUN_ORDER, statements, mask } from '../editor/analyze'
import { minutes } from '../catalog'
import { Icon } from '../ui/Icon'
import { useDismiss } from '../ui/useDismiss'
import { Watch } from '../viz/Viz'
import { Think } from './Think'
import { checkpointPrompt, introFrames, outroFrames } from '../narration'

const md = (s: string) => ({ __html: marked.parse(s, { async: false }) })
const mdInline = (s: string) => ({ __html: marked.parseInline(s, { async: false }) })

export type SchemaCol = { table: string; col: string; type: string; pk: boolean; fk: string | null }
type Out = { result?: Result; error?: string; explain?: string | null }

export const SCHEMA_SQL = `
SELECT c.relname, a.attname, format_type(a.atttypid, a.atttypmod),
  EXISTS (SELECT 1 FROM pg_constraint p WHERE p.conrelid = c.oid AND p.contype = 'p' AND a.attnum = ANY(p.conkey)),
  (SELECT f.relname FROM pg_constraint p JOIN pg_class f ON f.oid = p.confrelid
    WHERE p.conrelid = c.oid AND p.contype = 'f' AND a.attnum = ANY(p.conkey) LIMIT 1)
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace JOIN pg_attribute a ON a.attrelid = c.oid
WHERE n.nspname = 'public' AND c.relkind = 'r' AND a.attnum > 0 AND NOT a.attisdropped
ORDER BY c.relname, a.attnum`
export const toSchema = (r: Result) => r.rows.map(([table, col, type, pk, fk]) => ({ table, col, type, pk, fk }) as SchemaCol)
export const TIMEOUT_S = 20

/** Which dataset tables a piece of SQL reads, in order of first mention. */
export function tablesIn(sql: string, tables: string[]) {
  const m = mask(sql).toLowerCase()
  return tables.map((t) => ({ t, at: m.search(new RegExp(`\\b${t}\\b`)) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at).map((x) => x.t)
}

export function LessonPage() {
  const { route, go, link, done, markDone, dark } = useStore()
  const lesson: Lesson | null = route.kind === 'lesson' ? LESSONS[route.index] : null
  const cur = route.kind === 'lesson' ? route.index : -1
  const tab = route.kind === 'lesson' ? route.tab : -1
  const ex = lesson && tab >= 0 ? lesson.exercises[tab] : null
  const think = route.kind === 'lesson' ? route.think : undefined
  const rq = lesson && think !== undefined ? lesson.reasoning?.[think] ?? null : null
  const dsKey = lesson ? lesson.dataset : route.kind === 'sandbox' ? route.ds : 'ecommerce'
  const ds = DATASETS[dsKey]
  const docKey = `${lesson?.id ?? 'sandbox-' + dsKey}:${tab}`
  const initial = localStorage.getItem('q:' + docKey) ?? (ex ? '' : lesson?.example ?? ds.starter)

  const [ready, setReady] = useState(false)
  const [boots, setBoots] = useState(0)
  const [schema, setSchema] = useState<SchemaCol[]>([])
  const [schemaOpen, setSchemaOpen] = useState(false)
  const [focusTables, setFocusTables] = useState<string[]>([])
  // The outline is a side column on wide screens and an overlay on narrow ones (closed by default there).
  const wide = () => matchMedia('(min-width: 1241px)').matches
  const [outline, setOutline] = useState(() => wide() && localStorage.getItem('outline') !== '0')
  const [watching, setWatching] = useState(false)
  const [out, setOut] = useState<Out>({})
  const [status, setStatus] = useState<Grade | null>(null)
  const [hints, setHints] = useState(0)
  const [showSol, setShowSol] = useState(false)
  const [busy, setBusy] = useState(false)
  const editorText = useRef(initial)
  const [live, setLive] = useState(initial)

  useEffect(() => { if (route.kind === 'sandbox') localStorage.setItem('sbx', JSON.stringify(route.ds)) }, [route])
  useEffect(() => { if (wide()) localStorage.setItem('outline', outline ? '1' : '0') }, [outline])
  useEffect(() => { if (!wide()) setOutline(false) }, [route])
  useEffect(() => {
    document.title = `${lesson ? lesson.title + (ex ? ` · Exercise ${tab + 1}` : '') : `Playground · ${ds.name}`} | First Principles`
  }, [lesson, ex, tab, ds])

  useEffect(() => {
    let alive = true
    setReady(false)
    pg.raw(dsKey, SCHEMA_SQL).then((r) => { if (alive) { setSchema(toSchema(r)); setReady(true) } }, () => {})
    return () => { alive = false }
  }, [dsKey, boots])

  useEffect(() => {
    editorText.current = initial; setLive(initial); setOut({}); setStatus(null); setHints(0); setShowSol(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docKey])

  const types = useMemo(() => {
    const t: Record<string, Record<string, string>> = {}
    for (const c of schema) (t[c.table] ??= {})[c.col] = c.type
    return t
  }, [schema])
  const cmSchema = useMemo(() => Object.fromEntries(Object.entries(types).map(([t, cols]) => [t, Object.keys(cols)])), [types])
  const used = useMemo(() => tablesIn((ex ? ex.solution + '\n' + (ex.check ?? '') : lesson?.example ?? live), Object.keys(types)), [ex, lesson, live, types])

  const run = async () => {
    if (!ready || busy) return
    const sql = editorText.current
    localStorage.setItem('q:' + docKey, sql)
    setBusy(true); setStatus(null)
    const timer = setTimeout(() => stop(`Stopped after ${TIMEOUT_S} seconds.`), TIMEOUT_S * 1000)
    try {
      if (!lesson) {
        setOut({ result: await pg.raw(dsKey, sql) })
        if (/\b(create|alter|drop)\b/i.test(sql)) setSchema(toSchema(await pg.raw(dsKey, SCHEMA_SQL)))
      } else if (!ex) {
        setOut({ result: await pg.sandboxed(dsKey, sql) })
      } else {
        const g = await pg.grade(dsKey, ex, sql)
        setOut({ result: g.got }); setStatus(g)
        if (g.ok) markDone(`${lesson.id}#${tab}`)
      }
    } catch (e) {
      const msg = (e as Error).message
      if (msg !== STOPPED) setOut({ error: msg, explain: explainError(msg) })
    } finally {
      clearTimeout(timer)
      setBusy(false)
    }
  }

  const stop = (why = 'Stopped.') => {
    pg.stop()
    setReady(false)
    setOut({ error: why, explain: 'Postgres was restarted and the dataset reloaded, so nothing was changed. Long-running queries usually mean a missing join condition (a CROSS JOIN by accident) or a recursive CTE that never stops.' })
    setBoots((b) => b + 1)
  }

  const resetDb = async () => {
    if (!confirm(`Reload ${ds.name} from scratch? (Playground changes will be lost.)`)) return
    setReady(false)
    await pg.reset(dsKey)
    setBoots((b) => b + 1)
  }

  const openSchema = (focus: string[] = used) => { setFocusTables(focus); setSchemaOpen(true) }
  const solvedHere = lesson ? lessonProgress(lesson, done) : 0
  const scenes = lesson ? vizSources(lesson) : []
  const nextLesson = cur >= 0 && cur < LESSONS.length - 1 ? cur + 1 : null

  return (
    <div className={`player ${outline ? '' : 'no-outline'}`}>
      {outline && <Outline cur={cur} onClose={() => setOutline(false)} />}

      <article className="lesson-scroll">
        <div className="lesson-inner">
          <div className="crumbs">
            {!outline && <button className="icon-btn" onClick={() => setOutline(true)} aria-label="Show course outline"><Icon name="list" /></button>}
            <a {...link({ kind: 'course', course: 'sql' })}>SQL course</a>
            {lesson && <><Icon name="chevronRight" size={14} /><span>Level {lesson.level} · {LEVELS[lesson.level]}</span></>}
          </div>

          {lesson ? (
            <>
              <header className="lesson-head">
                <h1>{lesson.title}</h1>
                <div className="meta">
                  <span className="chip"><Icon name="database" size={14} /> {ds.name} data</span>
                  <span className="chip"><Icon name="clock" size={14} /> {minutes(lesson.exercises.length)} min</span>
                  <span className="chip"><Icon name="target" size={14} /> {solvedHere}/{lesson.exercises.length} exercises</span>
                  {lesson.reasoning?.length ? <span className="chip"><Icon name="bolt" size={14} /> {lesson.reasoning.length} reasoning</span> : null}
                  {lesson.capstone && <span className="chip accent">Capstone</span>}
                </div>
                <button className="watch-cta" onClick={() => setWatching(true)}>
                  <span className="watch-cta-icon"><Icon name="play" size={18} /></span>
                  <span><b>Watch this lesson</b><small>{scenes.length + 2} animated scenes · about {Math.max(1, Math.round((scenes.length + 1) * 0.6))} min</small></span>
                </button>
              </header>
              <Steps
                id={lesson.id}
                cards={[
                  ...sections(lesson.body),
                  ...(lesson.predict ? [{ title: 'Predict', body: ready ? <PredictBox key={lesson.id} p={lesson.predict} ds={dsKey} /> : <p className="muted">Loading Postgres…</p> }] : []),
                  ...(lesson.gotcha ? [{ title: 'Gotcha', body: <aside className="callout warn"><h4><Icon name="bolt" size={16} /> Common mistake</h4><Markdown md={lesson.gotcha} /></aside> }] : []),
                  { title: 'Key idea', body: <aside className="callout key"><h4><Icon name="bookmark" size={16} /> Remember</h4><ul>{lesson.keyidea.map((k, i) => <li key={i} dangerouslySetInnerHTML={mdInline(k)} />)}</ul><p className="muted">Now practise: pick <b>Exercise 1</b> in the workbench.</p></aside> },
                ]}
                end={nextLesson !== null ? <a className="btn btn-primary" {...link({ kind: 'lesson', index: nextLesson, tab: -1 })}>Next lesson <Icon name="arrowRight" size={16} /></a> : <span />}
              />
            </>
          ) : (
            <>
              <header className="lesson-head">
                <h1>Playground</h1>
                <p className="lede">Anything goes: queries, <code>CREATE TABLE</code>, <code>INSERT</code>, <code>UPDATE</code>. Unlike lessons, changes here stick until you press <b>Reset</b>.</p>
              </header>
              <div className="dataset-picker">
                {Object.entries(DATASETS).map(([k, d]) => (
                  <button key={k} className={`dataset-option ${k === dsKey ? 'on' : ''}`} onClick={() => go({ kind: 'sandbox', ds: k })}>
                    <Icon name="database" size={16} /><span><b>{d.name}</b><small>{d.about}</small></span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </article>

      <section className="bench" aria-label="Workbench">
        {lesson && (
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === -1 && !rq} className={tab === -1 && !rq ? 'on' : ''} onClick={() => go({ kind: 'lesson', index: cur, tab: -1 })}>Try it</button>
            {lesson.exercises.map((_, i) => (
              <button role="tab" key={i} aria-selected={tab === i} className={tab === i ? 'on' : ''} onClick={() => go({ kind: 'lesson', index: cur, tab: i })}>
                Exercise {i + 1} {done.includes(`${lesson.id}#${i}`) && <Icon name="check" size={13} className="ok" />}
              </button>
            ))}
            {lesson.reasoning?.map((_, i) => (
              <button role="tab" key={`t${i}`} aria-selected={think === i} className={`think-tab ${think === i ? 'on' : ''}`} onClick={() => go({ kind: 'lesson', index: cur, tab: -1, think: i })}>
                <Icon name="bolt" size={13} /> Think {i + 1} {done.includes(`${lesson.id}#t${i}`) && <Icon name="check" size={13} className="ok" />}
              </button>
            ))}
          </div>
        )}

        {rq && lesson && <Think r={rq} ds={dsKey} solved={done.includes(`${lesson.id}#t${think}`)} onSolved={() => markDone(`${lesson.id}#t${think}`)} />}
        {!rq && <>
        <div className="prompt">
          {ex ? <div className="prose" dangerouslySetInnerHTML={md(ex.prompt)} /> : <p className="muted">{lesson ? 'Play with the example: change it, break it, run it again. The data resets every run.' : `Exploring ${ds.name}.`}</p>}
          {used.length > 0 && (
            <div className="uses">
              <span className="muted small">{ex ? 'Tables used' : 'Tables'}</span>
              {used.map((t) => <button key={t} className="table-chip" title={Object.keys(types[t] ?? {}).join(', ')} onClick={() => openSchema([t])}><Icon name="table" size={13} /> {t}</button>)}
              <button className="link-btn small" onClick={() => openSchema()}>View schema</button>
            </div>
          )}
        </div>

        <Editor docKey={docKey} value={initial} onChange={(v) => { editorText.current = v; setLive(v) }} onRun={run} dark={dark} schema={cmSchema} types={types} />
        <ClauseGuide sql={live} />

        <div className="actions">
          {busy
            ? <button className="btn btn-danger" onClick={() => stop()}><Icon name="pause" size={15} /> Stop</button>
            : <button className="btn btn-primary" onClick={run} disabled={!ready}><Icon name="play" size={15} /> {ready ? 'Run' : 'Loading Postgres…'}</button>}
          {ex && ex.hints?.length ? <button className="btn btn-ghost" disabled={hints >= ex.hints.length} onClick={() => setHints(hints + 1)}>Hint {Math.min(hints + 1, ex.hints.length)}/{ex.hints.length}</button> : null}
          {ex && <button className="btn btn-ghost" onClick={() => setShowSol(true)}>Solution</button>}
          <button className="btn btn-ghost" onClick={() => openSchema()}><Icon name="table" size={15} /> Schema</button>
          <button className="btn btn-ghost" onClick={resetDb} disabled={!ready || busy}><Icon name="restart" size={15} /> Reset</button>
          <small className="kbd-hint muted"><kbd>Ctrl</kbd>+<kbd>Enter</kbd> run · <kbd>Ctrl</kbd>+<kbd>Space</kbd> suggest</small>
        </div>

        {ex && hints > 0 && <ol className="hints">{ex.hints!.slice(0, hints).map((h, i) => <li key={i} dangerouslySetInnerHTML={mdInline(h)} />)}</ol>}
        {ex && showSol && (
          <div className="solution">
            <pre><code>{ex.solution.trim()}</code></pre>
            {ex.explain && <div className="prose" dangerouslySetInnerHTML={md(ex.explain)} />}
          </div>
        )}

        {status && <p className={`status ${status.ok ? 'ok' : 'bad'}`} role="status"><Icon name={status.ok ? 'check' : 'x'} size={16} /> {status.msg}</p>}
        {status?.ok && lesson && isLessonDone(lesson, done) && nextLesson !== null && (
          <div className="callout success">Lesson complete. <a {...link({ kind: 'lesson', index: nextLesson, tab: -1 })}>Next: {LESSONS[nextLesson].title} →</a></div>
        )}
        {out.error && <div className="callout bad"><code>{out.error}</code>{out.explain && <p>{out.explain}</p>}</div>}
        {out.result && <ResultTable r={out.result} />}
        {status && !status.ok && status.want.cols.length > 0 && ex && <Compare g={status} ordered={!!ex.ordered} dml={!!ex.check} />}
        </>}
      </section>

      <SchemaPanel open={schemaOpen} schema={schema} focus={focusTables} dataset={ds.name} onClose={() => setSchemaOpen(false)} />
      {watching && lesson && (
        <Watch title={lesson.title} sources={scenes} before={introFrames(lesson, LEVELS[lesson.level])} after={outroFrames(lesson)} onClose={() => setWatching(false)}
          checkpoint={lesson.predict && ready ? {
            prompt: checkpointPrompt(lesson.predict.question),
            render: () => <PredictBox key={`watch-${lesson.id}`} p={lesson.predict!} ds={dsKey} />,
          } : undefined} />
      )}
    </div>
  )
}

function Outline({ cur, onClose }: { cur: number; onClose: () => void }) {
  const { link, done } = useStore()
  const box = useRef<HTMLElement>(null)
  useDismiss(!matchMedia('(min-width: 1241px)').matches, onClose, box)
  const level = cur >= 0 ? LESSONS[cur].level : 0
  const [open, setOpen] = useState<number[]>([level])
  useEffect(() => setOpen((o) => (o.includes(level) ? o : [...o, level])), [level])
  return (
    <nav className="outline" aria-label="Course outline" ref={box}>
      <div className="outline-head">
        <b>SQL from First Principles</b>
        <button className="icon-btn" onClick={onClose} aria-label="Hide course outline"><Icon name="chevronLeft" /></button>
      </div>
      {LEVELS.map((name, lv) => {
        const ls = LESSONS.map((l, i) => [l, i] as const).filter(([l]) => l.level === lv)
        const fin = ls.filter(([l]) => isLessonDone(l, done)).length
        const isOpen = open.includes(lv)
        return (
          <div key={lv} className="outline-level">
            <button className="outline-level-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? open.filter((x) => x !== lv) : [...open, lv])}>
              <span>Level {lv} · {name}</span><small className="tnum">{fin}/{ls.length}</small><Icon name="chevronDown" size={14} className="chev" />
            </button>
            {isOpen && ls.map(([l, i]) => {
              const n = lessonProgress(l, done), state = n === l.exercises.length ? 'done' : n ? 'started' : 'todo'
              return (
                <a key={l.id} className={`outline-item ${state} ${i === cur ? 'on' : ''}`} aria-current={i === cur ? 'page' : undefined} {...link({ kind: 'lesson', index: i, tab: -1 })}>
                  <span className="status-dot">{state === 'done' && <Icon name="check" size={11} />}</span>
                  <span className="grow">{l.title}</span>
                </a>
              )
            })}
          </div>
        )
      })}
    </nav>
  )
}

export function ResultTable({ r, max = 200, marks, mark }: { r: Result; max?: number; marks?: Set<number>; mark?: string }) {
  if (!r.cols.length) return <p className="muted">{r.message}</p>
  return (
    <div className="result">
      <table>
        <thead><tr>{r.cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
        <tbody>
          {r.rows.slice(0, max).map((row, i) => (
            <tr key={i} className={marks?.has(i) ? mark : undefined}>{row.map((v, j) => v === null ? <td key={j} className="null">NULL</td> : <td key={j} className={typeof v === 'number' ? 'num' : ''}>{String(v)}</td>)}</tr>
          ))}
        </tbody>
      </table>
      <small className="muted tnum">{r.rows.length} row{r.rows.length === 1 ? '' : 's'}{r.rows.length > max ? ` (showing first ${max})` : ''}</small>
    </div>
  )
}

export function Compare({ g, ordered, dml }: { g: Grade; ordered: boolean; dml: boolean }) {
  const { extra, missing } = diffRows(g.compared, g.want, ordered)
  return (
    <details className="compare">
      <summary>Compare your output with the expected output</summary>
      {dml && <p className="muted">This exercise changes data, so the grader compares the tables <b>after</b> your SQL ran, using its own check query.</p>}
      <p className="muted small"><span className="swatch extra" /> in yours but not expected · <span className="swatch missing" /> expected but missing from yours{ordered ? ' (row order matters here)' : ''}</p>
      <div className="side">
        <div><h4>Yours</h4><ResultTable r={g.compared} marks={extra} mark="extra" max={50} /></div>
        <div><h4>Expected</h4><ResultTable r={g.want} marks={missing} mark="missing" max={50} /></div>
      </div>
    </details>
  )
}

function ClauseGuide({ sql }: { sql: string }) {
  const used = new Set(statements(sql).flatMap((s) => s.map((c) => c.clause)))
  if (!used.size) return null
  return (
    <div className="clause-guide" aria-label="Order Postgres runs your clauses">
      <span className="muted">Runs as</span>
      {RUN_ORDER.filter((c) => c !== 'OFFSET' || used.has(c)).map((c, i) => (
        <span key={c} className={used.has(c) ? 'on' : ''}>{i > 0 && <i>→</i>}{c}</span>
      ))}
    </div>
  )
}

function PredictBox({ p, ds }: { p: Predict; ds: string }) {
  const [guess, setGuess] = useState('')
  const [res, setRes] = useState<{ ok: boolean; actual: string; result?: Result } | null>(null)
  const check = async (g: string) => {
    let result: Result | undefined, failed = false, err = ''
    try { result = await pg.sandboxed(ds, p.sql) } catch (e) { failed = true; err = (e as Error).message }
    if (p.kind === 'error') return setRes({ ok: (g === 'error') === failed, actual: failed ? `It fails: ${err}` : 'It runs fine.', result })
    if (!result) return setRes({ ok: false, actual: err })
    if (p.kind === 'rowcount') return setRes({ ok: Number(g) === result.rows.length, actual: `${result.rows.length} rows`, result })
    const v = result.rows[0]?.[0] ?? null
    const ok = compare({ cols: ['x'], rows: [[g.trim().toLowerCase() === 'null' ? null : g.trim()]] }, { cols: ['x'], rows: [[typeof v === 'string' ? v.trim() : v]] }).ok
      || String(v).toLowerCase() === g.trim().toLowerCase()
    setRes({ ok, actual: v === null ? 'NULL' : String(v), result })
  }
  return (
    <div className="callout predict">
      <h4><Icon name="target" size={16} /> Predict, then run</h4>
      <p dangerouslySetInnerHTML={mdInline(p.question)} />
      <pre><code>{p.sql.trim()}</code></pre>
      {!res && (p.kind === 'error' ? (
        <div className="row gap-s"><button className="btn btn-secondary" onClick={() => check('ok')}>It will run</button><button className="btn btn-secondary" onClick={() => check('error')}>It will fail</button></div>
      ) : (
        <form className="row gap-s" onSubmit={(e) => { e.preventDefault(); if (guess.trim()) check(guess) }}>
          <input className="input" value={guess} onChange={(e) => setGuess(e.target.value)} placeholder={p.kind === 'rowcount' ? 'How many rows?' : 'Your answer'} inputMode={p.kind === 'rowcount' ? 'numeric' : 'text'} aria-label="Your prediction" />
          <button className="btn btn-primary" type="submit">Check</button>
        </form>
      ))}
      {res && (
        <>
          <p className={`status ${res.ok ? 'ok' : 'bad'}`}><Icon name={res.ok ? 'check' : 'x'} size={16} /> {res.ok ? 'Your intuition was right.' : 'Not quite.'} Actual: {res.actual}</p>
          {res.result && <ResultTable r={res.result} max={8} />}
          <button className="btn btn-ghost btn-sm" onClick={() => { setRes(null); setGuess('') }}>Try again</button>
        </>
      )}
    </div>
  )
}

function SchemaPanel({ open, schema, focus, dataset, onClose }: { open: boolean; schema: SchemaCol[]; focus: string[]; dataset: string; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  useDismiss(open, onClose, box)
  useEffect(() => {
    if (open && focus[0]) box.current?.querySelector(`[data-table="${focus[0]}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [open, focus])
  const tables = [...new Set(schema.map((c) => c.table))].sort((a, b) => Number(focus.includes(b)) - Number(focus.includes(a)))
  return (
    <>
      <div className={`scrim ${open ? 'show' : ''}`} aria-hidden />
      <aside ref={box} className={`drawer ${open ? 'open' : ''}`} role="dialog" aria-modal="false" aria-label="Schema" aria-hidden={!open}>
        <div className="drawer-head">
          <div><span className="eyebrow">Schema</span><h3>{dataset}</h3></div>
          <button className="icon-btn" onClick={onClose} aria-label="Close schema"><Icon name="x" /></button>
        </div>
        <p className="muted small"><Icon name="bookmark" size={12} /> primary key · <span className="fk">→ table</span> foreign key (points to another table){focus.length > 0 && <> · <b>highlighted</b>: used here</>}</p>
        {tables.map((t) => (
          <div key={t} data-table={t} className={`tbl ${focus.includes(t) ? 'focus' : ''}`}>
            <h4><Icon name="table" size={14} /> {t}</h4>
            {schema.filter((c) => c.table === t).map((c) => (
              <div key={c.col} className="col">
                <span>{c.pk && <Icon name="bookmark" size={12} className="pk" />} {c.col}{c.fk && <em className="fk"> → {c.fk}</em>}</span>
                <code>{c.type}</code>
              </div>
            ))}
          </div>
        ))}
      </aside>
    </>
  )
}
