import { useRef, useState } from 'react'
import { LESSONS, useStore } from '../store'
import { supabase, signOut } from '../auth'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { COURSES } from '../catalog'
import { LEARN } from '../learn'
import { useDismiss } from './useDismiss'
import { PAGES } from '../Reference'
import { DATASETS } from '../datasets'
import type { Route } from '../route'

export function Avatar({ size = 30 }: { size?: number }) {
  const { user } = useStore()
  const meta = user?.user_metadata ?? {}
  const name = (meta.full_name || meta.user_name || user?.email || '?') as string
  const url = meta.avatar_url as string | undefined
  return url
    ? <img className="avatar" src={url} alt="" width={size} height={size} referrerPolicy="no-referrer" />
    : <span className="avatar avatar-initial" style={{ width: size, height: size }}>{name.trim()[0]?.toUpperCase()}</span>
}

export const displayName = (u: ReturnType<typeof useStore>['user']) =>
  ((u?.user_metadata?.full_name || u?.user_metadata?.user_name || u?.email || 'Learner') as string)

function Menu({ label, name, children, align = 'left', wide }: { label: React.ReactNode; name?: string; children: (close: () => void) => React.ReactNode; align?: 'left' | 'right'; wide?: boolean }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const close = () => setOpen(false)
  useDismiss(open, close, box)
  return (
    <div className="menu-wrap" ref={box}>
      <button className="nav-link" aria-label={name} aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(!open)}>{label}</button>
      {open && <div className={`popover ${align} ${wide ? 'wide' : ''}`} role="menu">{children(close)}</div>}
    </div>
  )
}

export function TopBar() {
  const { route, link, user, syncing, dark, setDark, go } = useStore()
  const active = (k: string) => (route.kind === k ? 'nav-link active' : 'nav-link')
  const sbx = localStorage.getItem('sbx')?.replace(/"/g, '')

  return (
    <header className="topbar">
      <a className="brand" {...link({ kind: 'home' })}>
        <Logo size={30} />
        <span className="brand-name">Day Zero</span>
      </a>
      <nav className="mainnav" aria-label="Main">
        <a className={`${active('home')} nav-min`} {...link({ kind: 'home' })}>Home</a>
        <a className={route.kind === 'track' ? 'nav-link active' : 'nav-link'} {...link({ kind: 'track' })}>Tracks</a>
        <Menu wide label={<span className={['course', 'lesson', 'read'].includes(route.kind) ? 'nav-on' : ''}>Courses <Icon name="chevronDown" size={14} /></span>}>
          {(close) => <>
            <div className="menu-items">{COURSES.filter((c) => c.status === 'live').map((c) => (
              <a key={c.slug} role="menuitem" className="menu-item" {...link({ kind: 'course', course: c.slug })} onClickCapture={close}>
                <b>{c.title}</b><small>{c.slug === 'sql' ? `${LESSONS.length} lessons` : `${LEARN[c.slug]?.length ?? 0} lessons`}, with videos</small>
              </a>
            ))}</div>
            <a role="menuitem" className="menu-item" {...link({ kind: 'track' })} onClickCapture={close}><b>All courses and tracks</b><small>See which courses each job needs</small></a>
          </>}
        </Menu>
        <a className={['jobs', 'sim', 'ticket'].includes(route.kind) ? 'nav-link active' : 'nav-link'} {...link({ kind: 'jobs' })}>Job simulations</a>
        <a className={`${active('proof')} nav-low`} {...link({ kind: 'proof' })}>Proof of work</a>
        <a className={route.kind === 'page' && route.slug === 'pricing' ? 'nav-link active' : 'nav-link'} {...link({ kind: 'page', slug: 'pricing' })}>Pricing</a>
        <a className={`${active('sandbox')} nav-low`} {...link({ kind: 'sandbox', ds: sbx && DATASETS[sbx] ? sbx : 'ecommerce' })}>Playground</a>
        <Menu label={<>Reference <Icon name="chevronDown" size={14} /></>}>
          {(close) => PAGES.filter((p) => !('hidden' in p)).map((p) => (
            <a key={p.slug} role="menuitem" className="menu-item" {...link({ kind: 'page', slug: p.slug })} onClickCapture={close}>
              <b>{p.title}</b><small>{p.blurb}</small>
            </a>
          )).concat(<a key="design" role="menuitem" className="menu-item" {...link({ kind: 'page', slug: 'design' })} onClickCapture={close}><b>Design system</b><small>Colours, type and components used across the app</small></a>)}
        </Menu>
      </nav>
      <div className="topbar-right">
        <button className="icon-btn" onClick={() => setDark(!dark)} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}><Icon name={dark ? 'sun' : 'moon'} /></button>
        {supabase && (user ? (
          <Menu align="right" label={<span className="who"><Avatar size={28} />{syncing && <span className="sync-dot" title="Syncing progress" />}<span className="who-name">{displayName(user).split(' ')[0]}</span><Icon name="chevronDown" size={14} /></span>}>
            {(close) => (
              <>
                <div className="menu-head"><Avatar size={36} /><div><b>{displayName(user)}</b><small>{user.email}</small></div></div>
                <a role="menuitem" className="menu-item row" {...link({ kind: 'account' })} onClickCapture={close}><Icon name="user" /> Profile & progress</a>
                <button role="menuitem" className="menu-item row" onClick={() => { close(); signOut().then(() => go({ kind: 'home' })) }}><Icon name="logout" /> Sign out</button>
              </>
            )}
          </Menu>
        ) : (
          <>
            <a className="btn btn-ghost btn-sm login" {...link({ kind: 'signin' })} onClickCapture={() => sessionStorage.setItem('afterSignIn', location.pathname)}>Log in</a>
            <a className="btn btn-primary btn-sm" {...link({ kind: 'signin' })} onClickCapture={() => { sessionStorage.setItem('afterSignIn', location.pathname); sessionStorage.setItem('signup', '1') }}>Sign up free</a>
          </>
        ))}
        <div className="phone-menu"><Menu align="right" name="Menu" label={<Icon name="menu" />}>
          {(close) => <>
            {([['Tracks', { kind: 'track' }], ['Job simulations', { kind: 'jobs' }], ['Playground', { kind: 'sandbox', ds: sbx && DATASETS[sbx] ? sbx : 'ecommerce' }], ['Proof of work', { kind: 'proof' }], ['Pricing', { kind: 'page', slug: 'pricing' }]] as [string, Route][]).map(([t, r]) => (
              <a key={t} role="menuitem" className="menu-item" {...link(r)} onClickCapture={close}><b>{t}</b></a>
            ))}
            {supabase && !user && <a role="menuitem" className="menu-item" {...link({ kind: 'signin' })} onClickCapture={() => { sessionStorage.setItem('afterSignIn', location.pathname); close() }}><b>Log in</b></a>}
            <p className="menu-label">Courses</p>
            {COURSES.filter((c) => c.status === 'live').map((c) => <a key={c.slug} role="menuitem" className="menu-item" {...link({ kind: 'course', course: c.slug })} onClickCapture={close}>{c.title}</a>)}
            <p className="menu-label">Reference</p>
            {PAGES.filter((p) => !('hidden' in p)).map((p) => <a key={p.slug} role="menuitem" className="menu-item" {...link({ kind: 'page', slug: p.slug })} onClickCapture={close}>{p.title}</a>)}
          </>}
        </Menu></div>
      </div>
    </header>
  )
}
