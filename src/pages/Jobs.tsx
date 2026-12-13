// Job simulations: the company list, a company's onboarding + ticket board, one ticket's workspace, and the proof page.
import { useEffect, useMemo, useRef, useState } from 'react'
import { marked } from 'marked'
import { SIMS, STAGES, STAGE_LABEL, UPCOMING, stageKey, ticketDone, type Company, type Stage, type Ticket } from '../sims'
import { useStore } from '../store'
import { DATASETS } from '../datasets'
import { pg, STOPPED } from '../engine/pg'
import type { Result } from '../engine/db'
import type { Grade } from '../engine/grade'
import { explainError } from '../engine/errors'
import { Editor } from '../Editor'
import { Icon } from '../ui/Icon'
import { userMd } from '../ui/userMd'
import { Think } from './Think'
import { Compare, ResultTable, SCHEMA_SQL, TIMEOUT_S, toSchema, type SchemaCol } from './LessonPage'
import { fetchPublicProof, getProfile, loadWork, saveProfile, saveWork, supabase, uploadProofs, type Profile, type PublicProof } from '../auth'
import { displayName } from '../ui/TopBar'
import { PASS, PAYMENTS_ON } from '../payments'
import { BuyPass } from './Pricing'

/** Paid tickets are gated only once payments are switched on. */
const isLocked = (t: Ticket, owned: string[]) => PAYMENTS_ON && !t.free && !owned.includes(PASS.product)

const md = (s: string) => ({ __html: marked.parse(s, { async: false }) })
const initials = (name: string) => name.split(' ').map((w) => w[0]).join('').slice(0, 2)
const companyDone = (c: Company, done: string[]) => c.tickets.filter((t) => ticketDone(c.slug, t.id, done)).length

function Person({ p }: { p: { name: string; role: string } }) {
  return <span className="person"><span className="avatar avatar-initial" aria-hidden>{initials(p.name)}</span><span><b>{p.name}</b><small className="muted">{p.role}</small></span></span>
}

/* ── /jobs ───────────────────────────────────────────────── */
export function JobsHome() {
  const { link, done } = useStore()
  return (
    <main className="page">
      <section className="page-head">
        <p className="eyebrow">Job simulations</p>
        <h1 className="display">Get the experience before the job.</h1>
        <p className="lede">Join a company, take real requests from its team, work with its messy data, catch its AI's mistakes and write the memo. Every ticket you close goes into a proof-of-work page you can share with recruiters.</p>
      </section>
      <div className="sim-grid">
        {SIMS.map((c) => {
          const n = companyDone(c, done)
          return (
            <a key={c.slug} className="card sim-card" {...link({ kind: 'sim', company: c.slug })}>
              <div className="row between"><span className="badge badge-live">Open</span><span className="muted small tnum">{n}/{c.tickets.length} tickets</span></div>
              <h3>{c.name}</h3>
              <p className="muted small">{c.industry} · {c.role}</p>
              <p>{c.tagline}</p>
              <span className="btn btn-primary">{n ? 'Back to work' : 'Join as ' + c.role} <Icon name="arrowRight" size={16} /></span>
            </a>
          )
        })}
        {UPCOMING.map((c) => (
          <div key={c.name} className="card sim-card soon">
            <span className="badge">Coming soon</span>
            <h3>{c.name}</h3>
            <p className="muted small">{c.industry} · {c.role}</p>
            <p>{c.tagline}</p>
          </div>
        ))}
      </div>
    </main>
  )
}

/* ── /jobs/:company ─────────────────────────────────────── */
export function CompanyPage({ slug }: { slug: string }) {
  const { link, done, owned } = useStore()
  const c = SIMS.find((x) => x.slug === slug)!
  const n = companyDone(c, done)
  return (
    <main className="page narrow-wide">
      <a className="crumb" {...link({ kind: 'jobs' })}>Job simulations</a>
      <section className="company-head">
        <div>
          <p className="eyebrow">{c.industry} · you are the {c.role}</p>
          <h1 className="display">{c.name}</h1>
          <p className="lede">{c.tagline}</p>
        </div>
        <aside className="card stat-card"><b className="tnum">{n}/{c.tickets.length}</b><span className="muted small">tickets closed</span>
          {n > 0 && <a className="btn btn-secondary btn-sm" {...link({ kind: 'proof' })}>Your proof of work</a>}</aside>
      </section>

      <section className="card welcome">
        <Person p={c.manager} />
        <div className="prose" dangerouslySetInnerHTML={md(c.welcome)} />
      </section>

      <section className="section">
        <div className="section-head"><h2>Your tickets</h2><p className="muted">Work them in order. Each one: frame the question, query it, review the AI's work, write the memo.</p></div>
        <ol className="ticket-list">
          {c.tickets.map((t, i) => {
            const stages = STAGES.filter((s) => done.includes(stageKey(c.slug, t.id, s))).length
            return (
              <li key={t.id}>
                <a className={`ticket-row ${stages === STAGES.length ? 'done' : stages ? 'started' : ''}`} {...link({ kind: 'ticket', company: c.slug, ticket: t.id })}>
                  <span className="ticket-num tnum">#{String(i + 1).padStart(2, '0')}</span>
                  <span className="grow"><b>{t.title}</b><small className="muted">from {t.from.name}, {t.from.role}</small></span>
                  {t.free ? <span className="badge">Free</span>
                    : !PAYMENTS_ON ? <span className="badge" title="Free during early access">Early access</span>
                    : isLocked(t, owned) ? <span className="badge"><Icon name="lock" size={12} /> Track Pass</span>
                    : <span className="badge badge-live">Unlocked</span>}
                  <span className="muted small tnum">{stages}/{STAGES.length}</span>
                  {stages === STAGES.length ? <Icon name="check" size={16} /> : <Icon name="chevronRight" size={16} />}
                </a>
              </li>
            )
          })}
        </ol>
      </section>
    </main>
  )
}

/* ── /jobs/:company/:ticket ─────────────────────────────── */
export function TicketPage({ company, ticket }: { company: string; ticket: string }) {
  const { link, done, markDone, owned } = useStore()
  const c = SIMS.find((x) => x.slug === company)!
  const idx = c.tickets.findIndex((t) => t.id === ticket)
  const t = c.tickets[idx]
  const has = (s: Stage) => done.includes(stageKey(c.slug, t.id, s))
  const firstOpen = STAGES.find((s) => !has(s)) ?? 'memo'
  const [stage, setStage] = useState<Stage>(firstOpen)
  useEffect(() => { setStage(STAGES.find((s) => !done.includes(stageKey(company, ticket, s))) ?? 'memo') }, [company, ticket]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.title = `${t.title} | ${c.name} | First Principles` }, [t, c])
  const finish = (s: Stage) => markDone(stageKey(c.slug, t.id, s))
  const next = c.tickets[idx + 1]
  const closed = ticketDone(c.slug, t.id, done)

  return (
    <main className="page ticket-page">
      <a className="crumb" {...link({ kind: 'sim', company: c.slug })}>{c.name} · tickets</a>
      <section className="card brief">
        <div className="row between"><Person p={t.from} /><span className="muted small">Ticket #{String(idx + 1).padStart(2, '0')}</span></div>
        <h1 className="ticket-title">{t.title}</h1>
        <blockquote className="message">{t.brief}</blockquote>
        {t.notes && <div className="prose small muted" dangerouslySetInnerHTML={md(t.notes)} />}
      </section>

      {isLocked(t, owned) ? (
        <section className="card locked">
          <Icon name="lock" size={20} />
          <h2>This ticket is part of the {PASS.name}</h2>
          <p className="muted">The first {c.tickets.filter((x) => x.free).length} tickets of every company are free. The pass unlocks every ticket in every Data Analyst simulation, now and as new companies open, for a one-time ₹{PASS.rupees.toLocaleString('en-IN')}.</p>
          <BuyPass />
          <a className="muted small" {...link({ kind: 'page', slug: 'pricing' })}>See what's included</a>
        </section>
      ) : (<>
      <nav className="stage-nav" aria-label="Ticket stages">
          {STAGES.map((s, i) => (
            <button key={s} className={`stage ${stage === s ? 'on' : ''} ${has(s) ? 'done' : ''}`} onClick={() => setStage(s)} aria-current={stage === s ? 'step' : undefined}>
              <span className="stage-num">{has(s) ? <Icon name="check" size={13} /> : i + 1}</span>{STAGE_LABEL[s]}
            </button>
          ))}
        </nav>
  
        <section className="card stage-body">
          {stage === 'frame' && <><StageIntro text="Before touching data, decide what the question really means." /><Think r={t.frame} ds={c.dataset} solved={has('frame')} onSolved={() => finish('frame')} /></>}
          {stage === 'query' && <QueryStage c={c} t={t} solved={has('query')} onSolved={() => finish('query')} />}
          {stage === 'review' && <><StageIntro text="The team's AI assistant already took a shot. Find what's wrong before anyone acts on it." /><Think r={t.review} ds={c.dataset} solved={has('review')} onSolved={() => finish('review')} /></>}
          {stage === 'memo' && <MemoStage c={c} t={t} solved={has('memo')} onSolved={() => finish('memo')} />}
          <div className="row between stage-foot">
            <span className="muted small">{closed ? 'Ticket closed. It is on your proof of work.' : `${STAGES.filter(has).length} of ${STAGES.length} stages done`}</span>
            {stage !== 'memo'
              ? <button className="btn btn-primary" onClick={() => setStage(STAGES[STAGES.indexOf(stage) + 1])} disabled={!has(stage)}>Next: {STAGE_LABEL[STAGES[STAGES.indexOf(stage) + 1]]} <Icon name="arrowRight" size={16} /></button>
              : closed && (next
                ? <a className="btn btn-primary" {...link({ kind: 'ticket', company: c.slug, ticket: next.id })}>Next ticket <Icon name="arrowRight" size={16} /></a>
                : <a className="btn btn-primary" {...link({ kind: 'proof' })}>See your proof of work <Icon name="arrowRight" size={16} /></a>)}
          </div>
        </section>
      </>)}
    </main>
  )
}

const StageIntro = ({ text }: { text: string }) => <p className="stage-intro muted">{text}</p>

function QueryStage({ c, t, solved, onSolved }: { c: Company; t: Ticket; solved: boolean; onSolved: () => void }) {
  const { dark } = useStore()
  const docKey = `sim:${c.slug}/${t.id}`
  const initial = loadWork(c.slug, t.id)?.query || localStorage.getItem('q:' + docKey) || '-- Explore first, then answer.\n' + DATASETS[c.dataset].starter
  const text = useRef(initial)
  const [schema, setSchema] = useState<SchemaCol[]>([])
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [out, setOut] = useState<{ result?: Result; error?: string; explain?: string | null }>({})
  const [g, setG] = useState<Grade | null>(null)
  const [hints, setHints] = useState(0)
  const [boots, setBoots] = useState(0)

  useEffect(() => {
    let alive = true
    pg.raw(c.dataset, SCHEMA_SQL).then((r) => { if (alive) { setSchema(toSchema(r)); setReady(true) } }, () => {})
    return () => { alive = false }
  }, [c.dataset, boots])
  const types = useMemo(() => {
    const m: Record<string, Record<string, string>> = {}
    for (const s of schema) (m[s.table] ??= {})[s.col] = s.type
    return m
  }, [schema])
  const cm = useMemo(() => Object.fromEntries(Object.entries(types).map(([k, v]) => [k, Object.keys(v)])), [types])

  const exec = async (submit: boolean) => {
    if (!ready || busy) return
    const sql = text.current
    localStorage.setItem('q:' + docKey, sql)
    setBusy(true); setG(null)
    const timer = setTimeout(() => { pg.stop(); setReady(false); setBoots((b) => b + 1); setOut({ error: `Stopped after ${TIMEOUT_S} seconds.`, explain: 'Usually a join without a condition. Postgres was restarted; nothing changed.' }) }, TIMEOUT_S * 1000)
    try {
      if (submit) {
        const r = await pg.grade(c.dataset, t.task, sql)
        setOut({ result: r.got }); setG(r)
        if (r.ok) { saveWork(c.slug, t.id, { query: sql }); onSolved() }
      } else setOut({ result: await pg.sandboxed(c.dataset, sql) })
    } catch (e) {
      const msg = (e as Error).message
      if (msg !== STOPPED) setOut({ error: msg, explain: explainError(msg) })
    } finally { clearTimeout(timer); setBusy(false) }
  }

  return (
    <div className="query-stage">
      <div className="prose" dangerouslySetInnerHTML={md(t.task.prompt)} />
      <details className="schema-mini"><summary>Tables in {DATASETS[c.dataset].name}</summary>
        <ul>{Object.entries(types).map(([tb, cols]) => <li key={tb}><b>{tb}</b> <span className="muted">{Object.keys(cols).join(', ')}</span></li>)}</ul>
      </details>
      <Editor docKey={docKey} value={initial} onChange={(v) => { text.current = v }} onRun={() => exec(false)} dark={dark} schema={cm} types={types} />
      <div className="row gap-s wrap">
        <button className="btn btn-secondary" onClick={() => exec(false)} disabled={!ready || busy}><Icon name="play" size={14} /> Run</button>
        <button className="btn btn-primary" onClick={() => exec(true)} disabled={!ready || busy}><Icon name="check" size={14} /> Submit answer</button>
        {!!t.task.hints?.length && hints < t.task.hints.length && <button className="btn btn-ghost" onClick={() => setHints(hints + 1)}>Hint {hints + 1}/{t.task.hints.length}</button>}
        {!ready && <span className="muted small">Loading {DATASETS[c.dataset].name}…</span>}
        {solved && !g && <span className="ok small"><Icon name="check" size={14} /> Solved</span>}
      </div>
      {hints > 0 && <ol className="hints">{t.task.hints!.slice(0, hints).map((h, i) => <li key={i} dangerouslySetInnerHTML={{ __html: marked.parseInline(h, { async: false }) }} />)}</ol>}
      {out.error && <div className="callout bad"><b>{out.error}</b>{out.explain && <p>{out.explain}</p>}</div>}
      {g && (g.ok ? <div className="callout success"><b>Correct.</b> Your numbers match. Now check the AI's version.</div> : <Compare g={g} ordered={!!t.task.ordered} dml={false} />)}
      {out.result && !(g && !g.ok) && <ResultTable r={out.result} />}
    </div>
  )
}

function MemoStage({ c, t, solved, onSolved }: { c: Company; t: Ticket; solved: boolean; onSolved: () => void }) {
  const [memo, setMemo] = useState(() => loadWork(c.slug, t.id)?.memo ?? '')
  const [checks, setChecks] = useState<boolean[]>(() => t.memo.rubric.map(() => solved))
  const [sample, setSample] = useState(solved)
  const ready = memo.trim().length >= 120 && checks.every(Boolean)
  const save = () => { saveWork(c.slug, t.id, { memo }); onSolved(); setSample(true) }
  return (
    <div className="memo-stage">
      <StageIntro text={`Reply to ${t.from.name.split(' ')[0]}. Answer first, then evidence, then what to do. Plain words.`} />
      <div className="prose" dangerouslySetInnerHTML={md(t.memo.prompt)} />
      <textarea className="memo-input" value={memo} onChange={(e) => setMemo(e.target.value)} rows={10} maxLength={8000}
        placeholder={'**Answer:** …\n\n**How I measured it:** …\n\n**Recommendation:** …'} aria-label="Your memo" />
      <p className="muted small">Markdown works: **bold**, - lists. {memo.trim().length < 120 && `At least 120 characters (${memo.trim().length} so far).`}</p>
      <fieldset className="rubric">
        <legend>Before you send it, check your memo does this:</legend>
        {t.memo.rubric.map((r, i) => (
          <label key={i}><input type="checkbox" checked={checks[i]} onChange={(e) => setChecks(checks.map((v, j) => (j === i ? e.target.checked : v)))} /> {r}</label>
        ))}
      </fieldset>
      <button className="btn btn-primary" onClick={save} disabled={!ready}>{solved ? 'Update memo' : 'Send memo and close ticket'}</button>
      {sample && (
        <div className="callout key sample-memo">
          <h4><Icon name="bookmark" size={16} /> How a senior analyst answered</h4>
          <div className="prose" dangerouslySetInnerHTML={md(t.memo.sample)} />
        </div>
      )}
    </div>
  )
}

/* ── /proof and /p/:slug ───────────────────────────────── */
type Entry = { company: Company; ticket: Ticket; query: string; memo: string; at: string }

function EntryCard({ e }: { e: Entry }) {
  const correct = e.ticket.review.choices.find((x) => x.correct)!
  return (
    <article className="card proof-entry">
      <p className="eyebrow">{e.company.name} · {e.company.role}</p>
      <h3>{e.ticket.title}</h3>
      <p className="muted small">Requested by {e.ticket.from.name}, {e.ticket.from.role} · closed {new Date(e.at).toLocaleDateString()}</p>
      <h4>The memo</h4>
      <div className="prose memo" dangerouslySetInnerHTML={userMd(e.memo)} />
      <details><summary>The query</summary><pre><code>{e.query}</code></pre></details>
      <details><summary>The AI mistake caught</summary><div className="prose small" dangerouslySetInnerHTML={md(correct.text)} /></details>
    </article>
  )
}

export function ProofPage({ slug }: { slug?: string }) {
  return slug ? <PublicProofView slug={slug} /> : <MyProof />
}

function MyProof() {
  const { link, done, user } = useStore()
  const entries: Entry[] = SIMS.flatMap((company) => company.tickets.filter((t) => ticketDone(company.slug, t.id, done)).flatMap((ticket) => {
    const w = loadWork(company.slug, ticket.id)
    return w && w.memo ? [{ company, ticket, query: w.query, memo: w.memo, at: w.at }] : []
  }))
  return (
    <main className="page narrow-wide">
      <section className="page-head">
        <p className="eyebrow">Proof of work</p>
        <h1 className="display">{user ? displayName(user) : 'Your work'}</h1>
        <p className="lede">Real requests, your analysis, the AI mistakes you caught, and the memo you sent. This is what you show a recruiter.</p>
      </section>
      {user && supabase ? <Publish entries={entries} /> : entries.length > 0 && (
        <div className="card row gap between wrap nudge"><span>Sign in to save this page and get a public link you can put on your resume and LinkedIn.</span><a className="btn btn-primary" {...link({ kind: 'signin' })} onClickCapture={() => sessionStorage.setItem('afterSignIn', '/proof')}>Sign in</a></div>
      )}
      {entries.length === 0
        ? <div className="card empty"><p>No closed tickets yet.</p><a className="btn btn-primary" {...link({ kind: 'jobs' })}>Start a job simulation <Icon name="arrowRight" size={16} /></a></div>
        : <div className="proof-list">{entries.map((e) => <EntryCard key={e.company.slug + e.ticket.id} e={e} />)}</div>}
    </main>
  )
}

function Publish({ entries }: { entries: Entry[] }) {
  const { user } = useStore()
  const [p, setP] = useState<Profile | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    getProfile().then((x) => setP(x ?? {
      slug: displayName(user).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'analyst',
      display_name: displayName(user), headline: 'Aspiring Data Analyst', published: false,
    }), (e) => setMsg(e.message))
  }, [user])
  if (!p) return null
  const save = async (published: boolean) => {
    setBusy(true); setMsg(null)
    try {
      await uploadProofs(entries.map((e) => ({ sim: e.company.slug, ticket: e.ticket.id, work: { query: e.query, memo: e.memo, at: e.at } })))
      await saveProfile({ ...p, published })
      setP({ ...p, published })
      setMsg(published ? 'Published. Anyone with the link can see it.' : 'Saved privately.')
    } catch (e) { setMsg((e as Error).message) } finally { setBusy(false) }
  }
  const url = `${location.origin}/p/${p.slug}`
  return (
    <section className="card publish">
      <div className="publish-fields">
        <label>Name on the page<input value={p.display_name} maxLength={80} onChange={(e) => setP({ ...p, display_name: e.target.value })} /></label>
        <label>Headline<input value={p.headline ?? ''} maxLength={160} onChange={(e) => setP({ ...p, headline: e.target.value })} /></label>
        <label>Link<span className="slug"><span className="muted">{location.host}/p/</span><input value={p.slug} maxLength={40} onChange={(e) => setP({ ...p, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} /></span></label>
      </div>
      <div className="row gap-s wrap">
        <button className="btn btn-primary" disabled={busy || p.slug.length < 3 || !p.display_name.trim()} onClick={() => save(true)}>{p.published ? 'Update public page' : 'Publish my page'}</button>
        {p.published && <button className="btn btn-ghost" disabled={busy} onClick={() => save(false)}>Make private</button>}
        {p.published && <a className="btn btn-ghost" href={url} target="_blank" rel="noreferrer">Open {url.replace(/^https?:\/\//, '')}</a>}
        {msg && <span className="small muted" role="status">{msg}</span>}
      </div>
    </section>
  )
}

function PublicProofView({ slug }: { slug: string }) {
  const [data, setData] = useState<PublicProof | null | undefined>(undefined)
  useEffect(() => { (supabase ? fetchPublicProof(slug) : Promise.resolve(null)).then(setData, () => setData(null)) }, [slug])
  useEffect(() => { if (data) document.title = `${data.name} · proof of work | First Principles` }, [data])
  if (data === undefined) return <main className="page"><p className="muted">Loading…</p></main>
  if (!data) return <main className="page narrow"><h1 className="display">Page not found</h1><p className="muted">This proof-of-work page doesn't exist or isn't public.</p></main>
  const entries: Entry[] = data.entries.flatMap((x) => {
    const company = SIMS.find((s) => s.slug === x.sim), ticket = company?.tickets.find((t) => t.id === x.ticket)
    return company && ticket ? [{ company, ticket, query: x.query, memo: x.memo, at: x.updated_at }] : []
  })
  return (
    <main className="page narrow-wide">
      <section className="page-head">
        <p className="eyebrow">Proof of work · First Principles job simulation</p>
        <h1 className="display">{data.name}</h1>
        {data.headline && <p className="lede">{data.headline}</p>}
        <p className="muted small">{entries.length} real-world ticket{entries.length === 1 ? '' : 's'} closed: each with the analysis, the query, an AI error caught, and the memo sent to the stakeholder.</p>
      </section>
      <div className="proof-list">{entries.map((e) => <EntryCard key={e.company.slug + e.ticket.id} e={e} />)}</div>
    </main>
  )
}
