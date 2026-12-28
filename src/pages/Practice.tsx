import { useState } from 'react'
import { marked } from 'marked'
import { labResults, type CodeEx, type Guess, type Lab } from '../practice'
import type { PyResult } from '../engine/python'
import { python } from '../engine/py'
import { PyEditor } from '../PyEditor'
import { useStore } from '../store'
import { Icon } from '../ui/Icon'

const md = (s: string) => ({ __html: marked.parse(s, { async: false }) })
const inline = (s: string) => ({ __html: marked.parseInline(s, { async: false }) })

/** One quick guess before the explanation. A wrong guess is fine: it still reveals why. */
export function GuessBox({ g }: { g: Guess }) {
  const [picked, setPicked] = useState<number | null>(null)
  return (
    <div className="guess">
      <h4><Icon name="target" size={15} /> Guess before you read on</h4>
      <p className="q" dangerouslySetInnerHTML={inline(g.q)} />
      <div className="guess-options">
        {g.options.map((o, i) => (
          <button key={i} disabled={picked !== null} onClick={() => setPicked(i)}
            className={picked === null ? '' : i === g.answer ? 'right' : i === picked ? 'wrong' : ''} dangerouslySetInnerHTML={inline(o)} />
        ))}
      </div>
      <div aria-live="polite">{picked !== null && <p className="why"><b>{picked === g.answer ? 'Good guess. ' : 'Not quite, and that is useful. '}</b><span dangerouslySetInnerHTML={inline(g.why)} /></p>}</div>
    </div>
  )
}

export function CodeExercise({ ex, id, solved, onSolved }: { ex: CodeEx; id: string; solved: boolean; onSolved: () => void }) {
  const { dark } = useStore()
  const key = `code:${id}`
  const [code, setCode] = useState(() => localStorage.getItem(key) ?? ex.starter)
  const [doc, setDoc] = useState(0)
  const [res, setRes] = useState<PyResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [hints, setHints] = useState(0)
  const [tries, setTries] = useState(0)
  const [shown, setShown] = useState(false)
  const change = (v: string) => { setCode(v); localStorage.setItem(key, v) }
  const run = async (check: boolean) => {
    setBusy(true); setRes(null)
    try {
      const r = await python(code, check ? ex.tests : undefined)
      setRes(r)
      if (check) { setTries((n) => n + 1); if (r.passed) onSolved() }
    } catch (e) { setRes({ out: '', error: (e as Error).message }) } finally { setBusy(false) }
  }
  return (
    <section className="practice">
      <h2>Build it: {ex.title}</h2>
      <div className="prose" dangerouslySetInnerHTML={md(ex.prompt)} />
      <PyEditor docKey={`${id}/${doc}`} value={code} onChange={change} onRun={() => run(false)} dark={dark} />
      <div className="actions">
        <button className="btn btn-primary" onClick={() => run(true)} disabled={busy}>{busy ? 'Running…' : 'Check my code'}</button>
        <button className="btn btn-secondary" onClick={() => run(false)} disabled={busy}><Icon name="play" size={15} /> Run</button>
        {hints < (ex.hints?.length ?? 0) && <button className="btn btn-ghost" onClick={() => setHints(hints + 1)}>Hint</button>}
        {(tries > 0 || solved) && <button className="btn btn-ghost" onClick={() => setShown(!shown)}>{shown ? 'Hide solution' : 'Show solution'}</button>}
        <button className="btn btn-ghost" onClick={() => { change(ex.starter); setDoc(doc + 1); setRes(null) }}>Reset</button>
      </div>
      {busy && <p className="muted small">Python runs in your browser. The first run takes a few seconds to load.</p>}
      {hints > 0 && <ol className="hints">{ex.hints!.slice(0, hints).map((h) => <li key={h} dangerouslySetInnerHTML={inline(h)} />)}</ol>}
      <div aria-live="polite" className="think">
        {res?.passed && <p className="status ok"><Icon name="check" size={16} /> All checks pass.</p>}
        {res?.error && <p className="status bad">{res.error}</p>}
        {res && (res.out ? <pre className="out"><code>{res.out}</code></pre> : !res.error && !res.passed && <p className="muted small">It ran and printed nothing. Use print() to look at a value.</p>)}
      </div>
      {solved && !res?.passed && <p className="ok small row gap-s"><Icon name="check" size={15} /> Solved earlier</p>}
      {shown && <div className="solution"><pre><code>{ex.solution.trim()}</code></pre></div>}
    </section>
  )
}

export function PromptLab({ lab, id, solved, onSolved }: { lab: Lab; id: string; solved: boolean; onSolved: () => void }) {
  const key = `lab:${id}`
  const [text, setText] = useState(() => localStorage.getItem(key) ?? lab.starter ?? '')
  const [tried, setTried] = useState<string | null>(null)
  const [shown, setShown] = useState(false)
  const ok = tried === null ? [] : labResults(lab, tried)
  const all = ok.length > 0 && ok.every(Boolean)
  const send = () => { setTried(text); if (labResults(lab, text).every(Boolean)) onSolved() }
  return (
    <section className="practice">
      <h2>Try it: {lab.title}</h2>
      <div className="prose" dangerouslySetInnerHTML={md(lab.prompt)} />
      <textarea aria-label="Your answer" value={text} onChange={(e) => { setText(e.target.value); localStorage.setItem(key, e.target.value) }} placeholder="Write it here…" />
      <div className="actions">
        <button className="btn btn-primary" onClick={send} disabled={!text.trim()}>Try it</button>
        {(tried !== null || solved) && <button className="btn btn-ghost" onClick={() => setShown(!shown)}>{shown ? 'Hide example' : 'Show a good example'}</button>}
      </div>
      <div aria-live="polite" className="think">
        {tried !== null && <>
          <ul className="checks">{lab.checks.map((c, i) => <li key={c.label} className={ok[i] ? 'ok' : 'no'}><Icon name={ok[i] ? 'check' : 'x'} size={15} />{c.label}</li>)}</ul>
          <div className="reply"><h4>{all ? 'The kind of reply this gets you' : 'The kind of reply this gets you so far'}</h4><p>{(all ? lab.strong : lab.weak).trim()}</p></div>
          <p className="muted small">This is a prepared example, not a live model. The checks look for the parts, so read your text once more yourself.</p>
        </>}
        {solved && !all && <p className="ok small row gap-s"><Icon name="check" size={15} /> Done earlier</p>}
        {shown && <div className="solution"><pre style={{ whiteSpace: 'pre-wrap' }}>{lab.solution.trim()}</pre></div>}
      </div>
    </section>
  )
}
