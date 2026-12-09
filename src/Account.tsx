import { useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { deleteAccount, PROVIDERS, signIn, signOut, takeSignInError } from './auth'

const PRIVACY = 'Signing in is optional. We store your name and email from GitHub or Google, and which exercises you completed. That\'s all: no queries, no tracking. Delete your account from this menu at any time.'

export function Account({ user, syncing }: { user: User | null; syncing: boolean }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(takeSignInError)
  const name = (user?.user_metadata?.full_name || user?.user_metadata?.user_name || user?.email || 'Account') as string

  return (
    <div className="account">
      <button className="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
        {user ? `${syncing ? '⟳' : '☁️'} ${name.split(' ')[0]}` : 'Sign in to save progress'}
      </button>
      {error && (
        <div className="menu signin-error" role="alert">
          <p><b>Sign-in didn't work.</b> {error}</p>
          <p className="muted">Try again in a minute. If it keeps happening, sign in with the other provider and let us know.</p>
          <button className="ghost" onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}
      {open && (
        <div className="menu" role="menu">
          {user ? (
            <>
              <p className="muted">Signed in as <b>{user.email ?? name}</b>. Progress syncs across your devices.</p>
              <button className="ghost" role="menuitem" onClick={() => { setOpen(false); signOut() }}>Sign out</button>
              <button className="ghost danger-text" role="menuitem" onClick={async () => {
                if (!confirm('Delete your account and the progress saved to it? This can\'t be undone. Progress in this browser stays.')) return
                try { await deleteAccount(); setOpen(false) } catch (e) { alert((e as Error).message) }
              }}>Delete my account</button>
            </>
          ) : (
            <>
              <p className="muted">Keep your progress on every device.</p>
              {PROVIDERS.map((p) => (
                <button key={p} className="ghost" role="menuitem" onClick={() => signIn(p)}>Continue with {p === 'github' ? 'GitHub' : 'Google'}</button>
              ))}
            </>
          )}
          <p className="muted small">{PRIVACY} <a href="/privacy">Privacy policy</a></p>
        </div>
      )}
    </div>
  )
}
