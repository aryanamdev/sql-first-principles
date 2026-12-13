import { useEffect, useState } from 'react'
import { marked } from 'marked'
import type { Reasoning } from '../content'
import type { Result } from '../engine/db'
import { pg } from '../engine/pg'
import { Icon } from '../ui/Icon'

const md = (s: string) => ({ __html: marked.parse(s, { async: false }) })
const mdInline = (s: string) => ({ __html: marked.parseInline(s, { async: false }) })

export const KIND_LABEL: Record<Reasoning['kind'], string> = {
  better: 'Which is better?', bug: 'Spot the bug', tool: 'Pick the tool', fast: 'Make it fast', concept: 'Think it through',
  frame: 'Frame the question', ai: 'Review the AI',
}

type Run = { result?: Result; error?: string; ms: number }

/** Run a query as evidence: rows and time, without leaving a trace (always rolled back). */
function Evidence({ sql, ds, label = 'Run it' }: { sql: string; ds: string; label?: string }) {
  const [run, setRun] = useState<Run | null>(null)
  const [busy, setBusy] = useState(false)
  const go = async () => {
    setBusy(true)
    const t = performance.now()
    try { const result = await pg.sandboxed(ds, sql); setRun({ result, ms: performance.now() - t }) }
    catch (e) { setRun({ error: (e as Error).message, ms: performance.now() - t }) }
    finally { setBusy(false) }
  }
  return (
    <div className="evidence">
      <pre><code>{sql.trim()}</code></pre>
      <div className="row gap-s">
        <button className="btn btn-ghost btn-sm" onClick={go} disabled={busy}><Icon name="play" size={13} /> {busy ? 'Running…' : label}</button>
        {run && (run.error
          ? <span className="small bad">Error: {run.error}</span>
          : <span className="small muted tnum">{run.result!.cols.length ? `${run.result!.rows.length} row${run.result!.rows.length === 1 ? '' : 's'}` : run.result!.message} · {Math.round(run.ms)} ms
              {run.result!.rows.length > 0 && run.result!.rows.length <= 3 && run.result!.cols.length <= 3 && <> · <code>{run.result!.rows.map((r) => r.map((v) => (v === null ? 'NULL' : String(v))).join(', ')).join(' | ')}</code></>}
            </span>)}
      </div>
    </div>
  )
}

export function Think({ r, ds, solved, onSolved }: { r: Reasoning; ds: string; solved: boolean; onSolved: () => void }) {
  const [picked, setPicked] = useState<number[]>([])
  useEffect(() => setPicked([]), [r])
  const correct = r.choices.findIndex((c) => c.correct)
  const won = picked.includes(correct)
  const reveal = won || picked.length >= 2 || solved
  const pick = (i: number) => {
    if (won || picked.includes(i)) return
    setPicked([...picked, i])
    if (i === correct) onSolved()
  }

  return (
    <div className="think">
      <div className="prompt">
        <span className={`kind-badge k-${r.kind}`}>{KIND_LABEL[r.kind]}</span>
        <div className="prose" dangerouslySetInnerHTML={md(r.prompt)} />
        {r.sql && <Evidence sql={r.sql} ds={ds} />}
      </div>

      <ol className="choices" aria-label="Choices">
        {r.choices.map((c, i) => {
          const state = picked.includes(i) || reveal ? (i === correct ? 'right' : picked.includes(i) ? 'wrong' : 'other') : ''
          return (
            <li key={i} className={`choice ${state}`}>
              <button className="choice-btn" onClick={() => pick(i)} disabled={won} aria-pressed={picked.includes(i)}>
                <span className="choice-letter">{state === 'right' ? <Icon name="check" size={14} /> : state === 'wrong' ? <Icon name="x" size={14} /> : String.fromCharCode(65 + i)}</span>
                <span className="grow" dangerouslySetInnerHTML={mdInline(c.text)} />
              </button>
              {c.sql && <Evidence sql={c.sql} ds={ds} />}
              {(picked.includes(i) || reveal) && <div className="why" dangerouslySetInnerHTML={md(c.why)} />}
            </li>
          )
        })}
      </ol>

      {!reveal && picked.length === 1 && <p className="muted small">Not that one. Read why above, then try another.</p>}
      {reveal && (
        <div className="callout key">
          <h4><Icon name="bookmark" size={16} /> Takeaway</h4>
          <div dangerouslySetInnerHTML={md(r.takeaway)} />
        </div>
      )}
    </div>
  )
}
