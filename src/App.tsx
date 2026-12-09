import { useEffect, useMemo, useRef, useState } from 'react'
import { marked } from 'marked'
import type { Result } from './engine/db'
import { compare, diffRows, type Grade } from './engine/grade'
import { pg, STOPPED } from './engine/pg'
import { explainError } from './engine/errors'
import { loadLessons, LEVELS, type Lesson, type Predict } from './content'
import { Editor } from './Editor'
import { PAGES, Reference, plainClick } from './Reference'
import { toPath, useRoute, type Route } from './route'
import { saveProgress, supabase, syncProgress, useUser } from './auth'
import { Account } from './Account'
import { Markdown, sections, Steps } from './Lesson'
import { RUN_ORDER, statements } from './editor/analyze'
import { DATASETS } from './datasets'

const LESSONS = loadLessons(import.meta.glob('/content/**/*.md', { query: '?raw', import: 'default', eager: true }))
const md = (s: string) => ({ __html: marked.parse(s, { async: false }) })
const mdInline = (s: string) => ({ __html: marked.parseInline(s, { async: false }) })

// Tiny persisted state helper.
function useStored<T>(key: string, init: T) {
  const [v, setV] = useState<T>(() => {
    const s = localStorage.getItem(key)
    return s === null ? init : JSON.parse(s)
  })
  useEffect(() => localStorage.setItem(key, JSON.stringify(v)), [key, v])
  return [v, setV] as const
}

type SchemaCol = { table: string; col: string; type: string; pk: boolean; fk: string | null }
type Out = { result?: Result; error?: string; explain?: string | null }

const SCHEMA_SQL = `
SELECT c.relname, a.attname, format_type(a.atttypid, a.atttypmod),
  EXISTS (SELECT 1 FROM pg_constraint p WHERE p.conrelid = c.oid AND p.contype = 'p' AND a.attnum = ANY(p.conkey)),
  (SELECT f.relname FROM pg_constraint p JOIN pg_class f ON f.oid = p.confrelid
    WHERE p.conrelid = c.oid AND p.contype = 'f' AND a.attnum = ANY(p.conkey) LIMIT 1)
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace JOIN pg_attribute a ON a.attrelid = c.oid
WHERE n.nspname = 'public' AND c.relkind = 'r' AND a.attnum > 0 AND NOT a.attisdropped
ORDER BY c.relname, a.attnum`
const toSchema = (r: Result) => r.rows.map(([table, col, type, pk, fk]) => ({ table, col, type, pk, fk }) as SchemaCol)
const TIMEOUT_S = 20 // auto-stop runaway queries

export default function App() {
  const [ready, setReady] = useState(false) // current dataset booted in the worker
  const [schema, setSchema] = useState<SchemaCol[]>([])
  const [route, go] = useRoute(LESSONS, Object.keys(DATASETS))
  const [done, setDone] = useStored<string[]>('done', [])
  const [dark, setDark] = useStored('dark', matchMedia('(prefers-color-scheme: dark)').matches)
  const [showSchema, setShowSchema] = useState(false)
  const [out, setOut] = useState<Out>({})
  const [status, setStatus] = useState<Grade | null>(null)
  const [hints, setHints] = useState(0)
  const [showSol, setShowSol] = useState(false)
  const [busy, setBusy] = useState(false)
  const [sbx, setSbx] = useStored('sbx', 'ecommerce') // last sandbox dataset, for the nav link
  const [boots, setBoots] = useState(0)
  const user = useUser()
  const [syncing, setSyncing] = useState(false)

  const isRef = route.kind === 'page'
  const cur = route.kind === 'lesson' ? route.index : -1
  const lesson: Lesson | null = route.kind === 'lesson' ? LESSONS[route.index] : null
  const tab = route.kind === 'lesson' ? route.tab : -1
  const ex = lesson && tab >= 0 ? lesson.exercises[tab] : null
  const dsKey = lesson ? lesson.dataset : route.kind === 'sandbox' ? route.ds : DATASETS[sbx] ? sbx : 'ecommerce'
  const openLesson = (index: number, t = -1) => go({ kind: 'lesson', index, tab: t })
  const setTab = (t: number) => openLesson(cur, t)
  // A real link (shareable, opens in a new tab on ctrl/middle-click) that navigates in-app on a plain click.
  const link = (r: Route) => ({ href: toPath(r, LESSONS), onClick: (e: React.MouseEvent) => { if (plainClick(e)) { e.preventDefault(); go(r) } } })
  const ds = DATASETS[dsKey]
  const docKey = `${lesson?.id ?? 'sandbox-' + dsKey}:${tab}`
  const initial = localStorage.getItem('q:' + docKey) ?? (ex ? '' : lesson?.example ?? ds.starter)
  const editorText = useRef(initial) // read at click time, so Run always uses exactly what's in the editor

  useEffect(() => document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light'), [dark])

  // On sign-in: merge this browser's progress with the account's (both directions).
  useEffect(() => {
    if (!user) return
    setSyncing(true)
    syncProgress(JSON.parse(localStorage.getItem('done') ?? '[]'))
      .then(setDone, (e) => console.warn('progress sync failed', e))
      .finally(() => setSyncing(false))
  }, [user, setDone])
  useEffect(() => { if (route.kind === 'sandbox') setSbx(route.ds) }, [route, setSbx])
  useEffect(() => {
    const t = lesson ? lesson.title + (ex ? ` · Exercise ${tab + 1}` : '') : route.kind === 'page' ? PAGES.find((p) => p.slug === route.slug)!.title : `Sandbox · ${ds.name}`
    document.title = `${t} | SQL from First Principles`
  }, [lesson, ex, tab, route, ds])

  useEffect(() => {
    // One Postgres per dataset inside the worker, booted on first use (~4s). Reading the schema boots it.
    let live = true
    setReady(false)
    pg.raw(dsKey, SCHEMA_SQL).then((r) => { if (live) { setSchema(toSchema(r)); setReady(true) } }, () => {})
    return () => { live = false }
  }, [dsKey, boots])

  // Reset per-view state when switching lesson/tab.
  useEffect(() => {
    editorText.current = initial; setLive(initial); setOut({}); setStatus(null); setHints(0); setShowSol(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docKey])

  const types = useMemo(() => {
    const t: Record<string, Record<string, string>> = {}
    for (const c of schema) (t[c.table] ??= {})[c.col] = c.type
    return t
  }, [schema])
  const [live, setLive] = useState(initial) // current editor text, for the clause-order guide

  const cmSchema = useMemo(() => {
    const s: Record<string, string[]> = {}
    for (const c of schema) (s[c.table] ??= []).push(c.col)
    return s
  }, [schema])

  const run = async () => {
    if (!ready || busy) return
    const sql = editorText.current
    localStorage.setItem('q:' + docKey, sql)
    setBusy(true); setStatus(null)
    const timer = setTimeout(() => stop(`Stopped after ${TIMEOUT_S} seconds.`), TIMEOUT_S * 1000)
    try {
      if (!lesson) {
        setOut({ result: await pg.raw(dsKey, sql) }) // sandbox: changes persist until Reset DB
        if (/\b(create|alter|drop)\b/i.test(sql)) setSchema(toSchema(await pg.raw(dsKey, SCHEMA_SQL)))
      } else if (!ex) {
        setOut({ result: await pg.sandboxed(dsKey, sql) })
      } else {
        const g = await pg.grade(dsKey, ex, sql)
        setOut({ result: g.got }); setStatus(g)
        const k = `${lesson.id}#${tab}`
        if (g.ok && !done.includes(k)) {
          setDone([...done, k])
          if (user) saveProgress([k]).catch((e) => console.warn('progress save failed', e))
        }
      }
    } catch (e) {
      const msg = (e as Error).message
      if (msg !== STOPPED) setOut({ error: msg, explain: explainError(msg) })
    } finally {
      clearTimeout(timer)
      setBusy(false)
    }
  }

  // Kill the worker mid-query; Postgres restarts and reloads the dataset.
  const stop = (why = 'Stopped.') => {
    pg.stop()
    setReady(false)
    setOut({ error: why, explain: 'Postgres was restarted and the dataset reloaded, so nothing was changed. Long-running queries usually mean a missing join condition (a CROSS JOIN by accident) or a recursive CTE that never stops.' })
    setBoots((b) => b + 1)
  }

  const resetDb = async () => {
    if (!confirm(`Reload ${ds.name} from scratch? (Sandbox changes will be lost.)`)) return
    setReady(false)
    await pg.reset(dsKey)
    setBoots((b) => b + 1)
  }

  const lessonDone = (l: Lesson) => l.exercises.filter((_, i) => done.includes(`${l.id}#${i}`)).length

  return (
    <div className={isRef ? 'app ref' : 'app'}>
      <header>
        <strong>🧱 SQL from First Principles</strong>
        <span className="spacer" />
        {supabase && <Account user={user} syncing={syncing} />}
        <button className="ghost" onClick={() => setShowSchema(!showSchema)}>{showSchema ? 'Hide schema' : 'Schema'}</button>
        <button className="ghost" onClick={() => setDark(!dark)} aria-label="Toggle theme">{dark ? '☀️' : '🌙'}</button>
      </header>

      <nav>
        {LEVELS.map((name, lv) => {
          const ls = LESSONS.map((l, i) => [l, i] as const).filter(([l]) => l.level === lv)
          if (!ls.length) return null
          return (
            <section key={lv}>
              <h3>Level {lv} · {name}</h3>
              {ls.map(([l, i]) => {
                const n = lessonDone(l)
                return (
                  <a key={l.id} className={i === cur ? 'on' : ''} aria-current={i === cur ? 'page' : undefined} {...link({ kind: 'lesson', index: i, tab: -1 })}>
                    <span>{l.title}</span>
                    <small className={n === l.exercises.length ? 'ok' : ''}>{n === l.exercises.length ? '✓' : n ? `${n}/${l.exercises.length}` : ''}</small>
                  </a>
                )
              })}
            </section>
          )
        })}
        <section>
          <h3>Practice</h3>
          <a className={route.kind === 'sandbox' ? 'on' : ''} {...link({ kind: 'sandbox', ds: sbx })}>🧪 Sandbox</a>
        </section>
        <section>
          <h3>Reference</h3>
          {PAGES.filter((p) => !('hidden' in p)).map((p) => <a key={p.slug} className={route.kind === 'page' && route.slug === p.slug ? 'on' : ''} {...link({ kind: 'page', slug: p.slug })}>{p.icon} {p.title}</a>)}
        </section>
      </nav>

      <article>
        {route.kind === 'page' ? <Reference page={route.slug} lessons={LESSONS} open={(i) => openLesson(i)} /> : lesson ? (
          <>
            <p className="eyebrow">Level {lesson.level} · {LEVELS[lesson.level]}{lesson.capstone ? ' · Capstone' : ''} · {ds.name} data</p>
            <h1>{lesson.title}</h1>
            <Steps
              id={lesson.id}
              cards={[
                ...sections(lesson.body),
                ...(lesson.predict ? [{ title: 'Predict', body: ready ? <PredictBox key={lesson.id} p={lesson.predict} ds={dsKey} /> : <p className="muted">Loading Postgres…</p> }] : []),
                ...(lesson.gotcha ? [{ title: 'Gotcha', body: <aside className="gotcha"><h4>⚠️ Common mistake</h4><Markdown md={lesson.gotcha} /></aside> }] : []),
                { title: 'Key idea', body: <aside className="keyidea"><h4>🔑 Remember</h4><ul>{lesson.keyidea.map((k, i) => <li key={i} dangerouslySetInnerHTML={mdInline(k)} />)}</ul><p className="muted">Now practise: pick <b>Exercise 1</b> on the right.</p></aside> },
              ]}
              end={cur < LESSONS.length - 1 ? <a className="primary" {...link({ kind: 'lesson', index: cur + 1, tab: -1 })}>Next lesson →</a> : <span />}
            />
          </>
        ) : (
          <>
            <p className="eyebrow">Sandbox</p>
            <h1>Free practice</h1>
            <div className="prose">
              <p>Anything goes: query, <code>CREATE TABLE</code>, <code>INSERT</code>, <code>UPDATE</code>. Unlike lessons, changes here <b>stick</b> until you press <b>Reset DB</b>.</p>
              <label className="row">Dataset:
                <select value={dsKey} onChange={(e) => go({ kind: 'sandbox', ds: e.target.value })}>
                  {Object.entries(DATASETS).map(([k, d]) => <option key={k} value={k}>{d.name}</option>)}
                </select>
              </label>
              <p><b>{ds.name}</b>: {ds.about} Open <b>Schema</b> (top right) to see every table.</p>
            </div>
          </>
        )}
      </article>

      {!isRef && <main className="bench">
        {lesson && (
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === -1} className={tab === -1 ? 'on' : ''} onClick={() => setTab(-1)}>Try it</button>
            {lesson.exercises.map((_, i) => (
              <button role="tab" key={i} aria-selected={tab === i} className={tab === i ? 'on' : ''} onClick={() => setTab(i)}>
                Exercise {i + 1} {done.includes(`${lesson.id}#${i}`) && <span className="ok">✓</span>}
              </button>
            ))}
          </div>
        )}
        <div className="prompt">
          {ex ? <div dangerouslySetInnerHTML={md(ex.prompt)} /> : lesson ? <p>Play with the example. Change it, break it, run it again: the data resets every run.</p> : <p>Sandbox mode.</p>}
        </div>

        <Editor docKey={docKey} value={initial} onChange={(v) => { editorText.current = v; setLive(v) }} onRun={run} dark={dark} schema={cmSchema} types={types} />
        <ClauseGuide sql={live} />

        <div className="actions">
          {busy
            ? <button className="primary danger" onClick={() => stop()}>Stop ■</button>
            : <button className="primary" onClick={run} disabled={!ready}>{ready ? 'Run ▶' : 'Loading Postgres…'}</button>}
          {ex && ex.hints?.length ? (
            <button className="ghost" disabled={hints >= ex.hints.length} onClick={() => setHints(hints + 1)}>Hint {Math.min(hints + 1, ex.hints.length)}/{ex.hints.length}</button>
          ) : null}
          {ex && <button className="ghost" onClick={() => setShowSol(true)}>Solution</button>}
          <button className="ghost" onClick={resetDb} disabled={!ready || busy}>Reset DB</button>
          <small className="spacer muted">Run: Ctrl/⌘ + Enter · Suggest: Ctrl + Space · Hover a word for help</small>
        </div>

        {ex && hints > 0 && <ol className="hints">{ex.hints!.slice(0, hints).map((h, i) => <li key={i} dangerouslySetInnerHTML={mdInline(h)} />)}</ol>}
        {ex && showSol && (
          <div className="solution">
            <pre>{ex.solution.trim()}</pre>
            {ex.explain && <div className="prose" dangerouslySetInnerHTML={md(ex.explain)} />}
          </div>
        )}

        {status && <p className={`status ${status.ok ? 'ok' : 'bad'}`}>{status.ok ? '✓ ' : '✗ '}{status.msg}</p>}
        {out.error && (
          <div className="error">
            <code>{out.error}</code>
            {out.explain && <p>💡 {out.explain}</p>}
          </div>
        )}
        {out.result && <ResultTable r={out.result} />}
        {status && !status.ok && status.want.cols.length > 0 && ex && <Compare g={status} ordered={!!ex.ordered} dml={!!ex.check} />}
      </main>}

      {showSchema && <SchemaPanel schema={schema} onClose={() => setShowSchema(false)} />}
    </div>
  )
}

function ResultTable({ r, max = 200, marks, mark }: { r: Result; max?: number; marks?: Set<number>; mark?: string }) {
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
      <small className="muted">{r.rows.length} row{r.rows.length === 1 ? '' : 's'}{r.rows.length > max ? ` (showing first ${max})` : ''}</small>
    </div>
  )
}

// Side by side after a wrong answer, with the rows that differ highlighted. Collapsed: it's half a spoiler.
function Compare({ g, ordered, dml }: { g: Grade; ordered: boolean; dml: boolean }) {
  const { extra, missing } = diffRows(g.compared, g.want, ordered)
  return (
    <details className="compare">
      <summary>Compare your output with the expected output</summary>
      {dml && <p className="muted">This exercise changes data, so the grader compares the tables <b>after</b> your SQL ran, using its own check query.</p>}
      <p className="muted"><span className="swatch extra" /> in yours but not expected · <span className="swatch missing" /> expected but missing from yours{ordered ? ' (row order matters here)' : ''}</p>
      <div className="side">
        <div><h4>Yours</h4><ResultTable r={g.compared} marks={extra} mark="extra" max={50} /></div>
        <div><h4>Expected</h4><ResultTable r={g.want} marks={missing} mark="missing" max={50} /></div>
      </div>
    </details>
  )
}

// Shows the order Postgres runs the clauses you've written, so the "logical order" is always in view.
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
    <aside className="predict">
      <h4>🤔 Predict, then run</h4>
      <p dangerouslySetInnerHTML={mdInline(p.question)} />
      <pre>{p.sql.trim()}</pre>
      {!res && (p.kind === 'error' ? (
        <div className="row"><button onClick={() => check('ok')}>It will run</button><button onClick={() => check('error')}>It will fail</button></div>
      ) : (
        <form className="row" onSubmit={(e) => { e.preventDefault(); if (guess.trim()) check(guess) }}>
          <input value={guess} onChange={(e) => setGuess(e.target.value)} placeholder={p.kind === 'rowcount' ? 'How many rows?' : 'Your answer'} inputMode={p.kind === 'rowcount' ? 'numeric' : 'text'} aria-label="Your prediction" />
          <button type="submit">Check</button>
        </form>
      ))}
      {res && (
        <>
          <p className={res.ok ? 'ok' : 'bad'}><b>{res.ok ? '✓ Your intuition was right.' : '✗ Not quite.'}</b> Actual: {res.actual}</p>
          {res.result && <ResultTable r={res.result} max={8} />}
          <button className="ghost" onClick={() => { setRes(null); setGuess('') }}>Try again</button>
        </>
      )}
    </aside>
  )
}

function SchemaPanel({ schema, onClose }: { schema: SchemaCol[]; onClose: () => void }) {
  const tables = [...new Set(schema.map((c) => c.table))]
  return (
    <div className="drawer" role="dialog" aria-label="Schema">
      <div className="row"><h3>Schema</h3><span className="spacer" /><button className="ghost" onClick={onClose}>✕</button></div>
      <p className="muted">🔑 primary key · → points to another table (foreign key)</p>
      {tables.map((t) => (
        <div key={t} className="tbl">
          <h4>{t}</h4>
          {schema.filter((c) => c.table === t).map((c) => (
            <div key={c.col} className="col">
              <span>{c.pk ? '🔑 ' : ''}{c.col}{c.fk && <em> → {c.fk}</em>}</span>
              <code>{c.type}</code>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
