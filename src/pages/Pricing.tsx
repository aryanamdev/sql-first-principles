// Pricing: free forever, one-time Track Pass, cohort (soon), colleges. Payments only switch on with VITE_PAYMENTS=on.
import { useState } from 'react'
import { useStore } from '../store'
import { PASS, PAYMENTS_ON, buy } from '../payments'
import { COURSES } from '../catalog'
import { SIMS } from '../sims'
import { Icon } from '../ui/Icon'

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

/** The one buy button, used on the pricing page and on locked tickets. */
export function BuyPass() {
  const { user, owned, refreshOwned, link } = useStore()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  if (!PAYMENTS_ON) return <span className="badge">Free during early access</span>
  if (owned.includes(PASS.product)) return <span className="ok row gap-s"><Icon name="check" size={16} /> You have the {PASS.name}</span>
  if (!user) return <a className="btn btn-primary" {...link({ kind: 'signin' })} onClickCapture={() => sessionStorage.setItem('afterSignIn', location.pathname)}>Sign in to buy</a>

  const go = async () => {
    setBusy(true); setMsg(null)
    try {
      if (await buy(PASS.product, user)) { await refreshOwned(); setMsg({ ok: true, text: 'Payment confirmed. Everything is unlocked.' }) }
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }) } finally { setBusy(false) }
  }
  return (
    <div className="buy">
      <button className="btn btn-primary btn-lg" onClick={go} disabled={busy}>{busy ? 'Opening payment…' : `Buy for ${inr(PASS.rupees)}`}</button>
      <small className="muted">One-time payment by UPI, card or netbanking. Full refund within 7 days.</small>
      {msg && <p className={msg.ok ? 'ok small' : 'bad small'} role="status">{msg.text}</p>}
    </div>
  )
}

export function Pricing() {
  const { link } = useStore()
  const da = SIMS.filter((c) => c.track === 'data-analyst')
  const free = da.reduce((n, c) => n + c.tickets.filter((t) => t.free).length, 0)
  const all = da.reduce((n, c) => n + c.tickets.length, 0)
  return (
    <main className="page">
      <section className="page-head">
        <h1 className="display">Pay once, for the experience.</h1>
        <p className="lede">Learning the logic is free. The full job simulations, where you build the proof recruiters look at, are a one-time pass. No subscriptions.</p>
      </section>

      <div className="plans">
        <article className="card plan">
          <h3>Free</h3>
          <p className="price">₹0</p>
          <ul className="checklist">
            <li><Icon name="check" size={16} />All {COURSES.length} courses, including the full SQL course: lessons, videos, exercises, reasoning challenges</li>
            <li><Icon name="check" size={16} />Notes, cheat sheet, gotchas, patterns</li>
            <li><Icon name="check" size={16} />The first 2 tickets of every job simulation ({free} tickets)</li>
            <li><Icon name="check" size={16} />Your proof-of-work page</li>
          </ul>
          <a className="btn btn-secondary" {...link({ kind: 'jobs' })}>Start free</a>
        </article>

        <article className="card plan featured">
          <h3>{PASS.name}</h3>
          <p className="price">{inr(PASS.rupees)} <small className="muted">one-time</small></p>
          <ul className="checklist">
            <li><Icon name="check" size={16} />Everything in Free</li>
            <li><Icon name="check" size={16} />Every ticket in every Data Analyst simulation ({all} today: {da.map((c) => c.name).join(', ')})</li>
            <li><Icon name="check" size={16} />New companies in the track as they open, at no extra cost</li>
            <li><Icon name="check" size={16} />A fuller proof-of-work page to share with recruiters</li>
          </ul>
          <BuyPass />
        </article>

        <article className="card plan soon">
          <h3>Mentor cohort</h3>
          <p className="price muted">Coming soon</p>
          <ul className="checklist">
            <li><Icon name="check" size={16} />Everything in the Track Pass</li>
            <li><Icon name="check" size={16} />Human review of your memos</li>
            <li><Icon name="check" size={16} />A mock stakeholder meeting</li>
            <li><Icon name="check" size={16} />Resume and LinkedIn review</li>
          </ul>
        </article>

        <article className="card plan">
          <h3>Colleges</h3>
          <p className="price">Per student</p>
          <ul className="checklist">
            <li><Icon name="check" size={16} />Every track for a whole batch</li>
            <li><Icon name="check" size={16} />A readiness view for the placement cell</li>
            <li><Icon name="check" size={16} />A free 2-week pilot first</li>
          </ul>
          <a className="btn btn-secondary" {...link({ kind: 'page', slug: 'colleges' })}>For colleges</a>
        </article>
      </div>

      <section className="section narrow-wide faq">
        <h2>Questions</h2>
        <h4>Is it a subscription?</h4><p className="muted">No. You pay once and keep access to the track, including companies added later.</p>
        <h4>Can I get a refund?</h4><p className="muted">Yes, in full, within 7 days of buying, for any reason. See the <a {...link({ kind: 'page', slug: 'refunds' })}>refund policy</a>.</p>
        <h4>Do you guarantee a job?</h4><p className="muted">No one honestly can. We give you real-style experience and proof of how you think; you still need to apply and interview.</p>
        <h4>How do I pay?</h4><p className="muted">UPI, debit and credit cards, or netbanking, through Razorpay. We never see your card or bank details.</p>
        <p className="small muted"><a {...link({ kind: 'page', slug: 'terms' })}>Terms</a> · <a {...link({ kind: 'page', slug: 'refunds' })}>Refunds</a> · <a {...link({ kind: 'page', slug: 'privacy' })}>Privacy</a> · <a {...link({ kind: 'page', slug: 'contact' })}>Contact</a></p>
      </section>
    </main>
  )
}
