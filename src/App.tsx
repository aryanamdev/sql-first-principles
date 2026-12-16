import { useEffect, useState } from 'react'
import { StoreProvider, LESSONS, useStore } from './store'
import { TopBar } from './ui/TopBar'
import { Home } from './pages/Home'
import { Course } from './pages/Course'
import { LessonPage } from './pages/LessonPage'
import { SignIn, AccountPage } from './pages/Auth'
import { PAGES, Reference } from './Reference'
import { COURSES, TRACKS } from './catalog'
import { takeSignInError } from './auth'
import { Icon } from './ui/Icon'
import { CompanyPage, JobsHome, ProofPage, TicketPage } from './pages/Jobs'
import { SIMS } from './sims'
import { Pricing } from './pages/Pricing'
import { Tracks, TrackPage } from './pages/Tracks'
import { ReadPage } from './pages/Learn'
import { DesignSystem } from './pages/Design'

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>
}

function Shell() {
  const { route, go, link } = useStore()
  const [authError, setAuthError] = useState(takeSignInError)
  const workspace = route.kind === 'lesson' || route.kind === 'sandbox'

  useEffect(() => {
    if (workspace) return // the lesson player sets its own title
    const t = route.kind === 'home' ? 'Get the experience before the job'
      : route.kind === 'course' ? COURSES.find((c) => c.slug === route.course)?.title ?? 'Course'
      : route.kind === 'read' ? '' // the lesson page sets its own
      : route.kind === 'signin' ? 'Sign in' : route.kind === 'account' ? 'Your profile'
      : route.kind === 'track' ? (route.slug ? TRACKS.find((t) => t.slug === route.slug)!.title + ' curriculum' : 'Role tracks')
      : route.kind === 'page' ? (route.slug === 'pricing' ? 'Pricing' : route.slug === 'design' ? 'Design system' : PAGES.find((p) => p.slug === route.slug)?.title ?? '')
      : route.kind === 'jobs' ? 'Job simulations'
      : route.kind === 'sim' ? SIMS.find((c) => c.slug === route.company)?.name ?? ''
      : route.kind === 'proof' ? 'Proof of work' : ''
    if (route.kind === 'ticket' || route.kind === 'read' || (route.kind === 'proof' && route.slug)) return // those pages set their own
    document.title = `${t} | Day Zero`
  }, [route, workspace])

  return (
    <div className={`app ${workspace ? 'is-workspace' : ''}`}>
      <a className="skip" href="#main">Skip to content</a>
      <TopBar />
      {authError && (
        <div className="banner bad" role="alert">
          <span><b>Sign-in didn't work.</b> {authError}</span>
          <a className="btn btn-ghost btn-sm" {...link({ kind: 'signin' })} onClickCapture={() => setAuthError(null)}>Try again</a>
          <button className="icon-btn" onClick={() => setAuthError(null)} aria-label="Dismiss"><Icon name="x" /></button>
        </div>
      )}
      <div id="main" className="main">
        {route.kind === 'home' && <Home />}
        {route.kind === 'course' && <Course slug={route.course} />}
        {workspace && <LessonPage />}
        {route.kind === 'signin' && <SignIn />}
        {route.kind === 'account' && <AccountPage />}
        {route.kind === 'jobs' && <JobsHome />}
        {route.kind === 'sim' && <CompanyPage slug={route.company} />}
        {route.kind === 'ticket' && <TicketPage key={route.ticket} company={route.company} ticket={route.ticket} />}
        {route.kind === 'proof' && <ProofPage slug={route.slug} />}
        {route.kind === 'read' && <ReadPage key={route.lesson} course={route.course} lesson={route.lesson} />}
        {route.kind === 'track' && (route.slug ? <TrackPage slug={route.slug} /> : <Tracks />)}
        {route.kind === 'page' && route.slug === 'pricing' && <Pricing />}
        {route.kind === 'page' && route.slug === 'design' && <DesignSystem />}
        {route.kind === 'page' && route.slug !== 'pricing' && route.slug !== 'design' && <main className="page"><Reference page={route.slug} lessons={LESSONS} open={(i) => go({ kind: 'lesson', index: i, tab: -1 })} /></main>}
      </div>
    </div>
  )
}
