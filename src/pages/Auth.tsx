import { useEffect, useState } from 'react'
import { LESSONS, isLessonDone, lessonProgress, useStore } from '../store'
import { deleteAccount, PROVIDERS, signIn, signOut, supabase, type Provider } from '../auth'
import { LEVELS } from '../content'
import { GithubMark, GoogleMark, Icon } from '../ui/Icon'
import { Avatar, displayName } from '../ui/TopBar'
import { ProgressRing, TOTAL_EXERCISES, exercisesDone } from './Home'
import { Logo } from '../ui/Logo'

const LABEL: Record<Provider, string> = { github: 'GitHub', google: 'Google' }

export function SignIn() {
  const { user, go, link } = useStore()
  const [busy, setBusy] = useState<Provider | null>(null)
  const [signup] = useState(() => sessionStorage.getItem('signup') === '1')
  useEffect(() => { sessionStorage.removeItem('signup') }, [])

  // Back where the learner came from once the provider redirects here signed in.
  useEffect(() => {
    if (!user) return
    const back = sessionStorage.getItem('afterSignIn')
    sessionStorage.removeItem('afterSignIn')
    if (back && back !== '/signin') { history.replaceState(null, '', back); dispatchEvent(new PopStateEvent('popstate')) }
    else go({ kind: 'account' })
  }, [user, go])

  return (
    <main className="auth-page">
      <div className="auth-card card">
        <span className="auth-logo"><Logo size={52} /></span>
        <h1>{signup ? 'Create your free account' : 'Welcome back'}</h1>
        <p className="muted">{signup
          ? 'One click with GitHub or Google. Your progress is saved and follows you to every device.'
          : 'Log in to pick up where you left off, on any device.'}</p>
        {supabase ? (
          <div className="auth-buttons">
            {PROVIDERS.map((p) => (
              <button key={p} className={`btn btn-provider ${p}`} disabled={busy !== null} onClick={() => { setBusy(p); signIn(p).catch(() => setBusy(null)) }}>
                {p === 'github' ? <GithubMark /> : <GoogleMark />} {busy === p ? 'Redirecting…' : `Continue with ${LABEL[p]}`}
              </button>
            ))}
          </div>
        ) : <p className="callout">Sign-in isn't configured for this copy of the app.</p>}
        <p className="fine">New here? The same buttons create your account. We store your name, email and completed exercises, nothing else. <a {...link({ kind: 'page', slug: 'privacy' })}>Privacy policy</a></p>
      </div>
    </main>
  )
}

export function AccountPage() {
  const { user, link, done, go } = useStore()
  const [deleting, setDeleting] = useState(false)
  if (!user) return (
    <main className="page narrow center">
      <h1 className="display">Your profile</h1>
      <p className="lede">Sign in to keep your progress across devices.</p>
      <a className="btn btn-primary btn-lg" {...link({ kind: 'signin' })}>Sign in</a>
    </main>
  )

  const providers = (user.app_metadata?.providers as string[] | undefined) ?? [user.app_metadata?.provider as string]
  const pct = exercisesDone(done) / TOTAL_EXERCISES

  return (
    <main className="page">
      <section className="profile-head card">
        <Avatar size={72} />
        <div className="grow">
          <h1>{displayName(user)}</h1>
          <p className="muted">{user.email}</p>
          <div className="row gap-s">{providers.filter(Boolean).map((p) => <span key={p} className="badge">{p === 'github' ? <GithubMark size={13} /> : <GoogleMark size={13} />} {LABEL[p as Provider] ?? p}</span>)}</div>
        </div>
        <button className="btn btn-ghost" onClick={() => signOut().then(() => go({ kind: 'home' }))}><Icon name="logout" size={16} /> Sign out</button>
      </section>

      <section className="section">
        <div className="section-head"><h2>SQL from First Principles</h2></div>
        <div className="card progress-overview">
          <ProgressRing value={pct} size={110} stroke={9} />
          <dl className="kpis">
            <div><dt>Exercises solved</dt><dd className="tnum">{exercisesDone(done)}<small> / {TOTAL_EXERCISES}</small></dd></div>
            <div><dt>Lessons complete</dt><dd className="tnum">{LESSONS.filter((l) => isLessonDone(l, done)).length}<small> / {LESSONS.length}</small></dd></div>
            <div><dt>Capstones</dt><dd className="tnum">{LESSONS.filter((l) => l.capstone && isLessonDone(l, done)).length}<small> / {LESSONS.filter((l) => l.capstone).length}</small></dd></div>
          </dl>
        </div>
        <ul className="level-bars">
          {LEVELS.map((name, lv) => {
            const ls = LESSONS.filter((l) => l.level === lv)
            const solved = ls.reduce((n, l) => n + lessonProgress(l, done), 0)
            const total = ls.reduce((n, l) => n + l.exercises.length, 0)
            return (
              <li key={lv}>
                <span><b>Level {lv}</b> {name}</span>
                <div className="bar"><i style={{ width: `${(solved / total) * 100}%` }} /></div>
                <span className="muted small tnum">{solved}/{total}</span>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="section danger-zone">
        <h2>Delete account</h2>
        <p className="muted">Permanently removes your account and the progress saved to it. Progress in this browser stays until you clear it.</p>
        <button className="btn btn-danger" disabled={deleting} onClick={async () => {
          if (!confirm('Delete your account and its saved progress? This cannot be undone.')) return
          setDeleting(true)
          try { await deleteAccount(); go({ kind: 'home' }) } catch (e) { alert((e as Error).message); setDeleting(false) }
        }}><Icon name="trash" size={16} /> {deleting ? 'Deleting…' : 'Delete my account'}</button>
      </section>
    </main>
  )
}
