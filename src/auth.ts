// Optional sign-in (GitHub / Google via Supabase) that syncs completed exercises across devices.
// Without VITE_SUPABASE_URL + VITE_SUPABASE_PUBLISHABLE_KEY the app runs exactly as before: no sign-in UI.
import { useEffect, useState } from 'react'
import { createClient, type User } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
export const supabase = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null

export type Provider = 'github' | 'google'
// Only offer providers that are enabled in the Supabase project. Default: GitHub only.
export const PROVIDERS = ((import.meta.env.VITE_SUPABASE_PROVIDERS as string | undefined) ?? 'github')
  .split(',').map((p) => p.trim()).filter((p): p is Provider => p === 'github' || p === 'google')

export function useUser() {
  const [user, setUser] = useState<User | null>(null)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  return user
}

export const signIn = (provider: Provider) =>
  supabase!.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname } })

export const signOut = () => supabase!.auth.signOut()

/** A failed sign-in comes back as ?error_description=… (and #…). Read it once, then clean the address bar. */
export function takeSignInError(): string | null {
  const params = new URLSearchParams(location.search + '&' + location.hash.slice(1))
  const msg = params.get('error_description')
  if (!msg) return null
  history.replaceState(null, '', location.pathname)
  return msg
}

export async function deleteAccount() {
  const { error } = await supabase!.rpc('delete_my_account')
  if (error) throw error
  await supabase!.auth.signOut()
}

/** Merge this browser's progress with the account's: upload what the server lacks, return the union. */
export async function syncProgress(local: string[]): Promise<string[]> {
  const { data, error } = await supabase!.from('progress').select('exercise')
  if (error) throw error
  const remote = new Set(data.map((r) => r.exercise as string))
  const missing = local.filter((k) => !remote.has(k))
  if (missing.length) await saveProgress(missing)
  return [...new Set([...local, ...remote])]
}

export async function saveProgress(exercises: string[]) {
  const { error } = await supabase!.from('progress')
    .upsert(exercises.map((exercise) => ({ exercise })), { onConflict: 'user_id,exercise', ignoreDuplicates: true })
  if (error) throw error
}

// ── Proof of work ─────────────────────────────────────────────
// Each closed ticket is saved locally (localStorage "work:<company>/<ticket>") and, when signed in, to `proofs`.
// A public page exists only if the learner publishes a profile; anyone can read it via the public_proof(slug) function.
export type Work = { query: string; memo: string; at: string }
export type Profile = { slug: string; display_name: string; headline: string | null; published: boolean }
export type PublicProof = { name: string; headline: string | null; entries: { sim: string; ticket: string; query: string; memo: string; updated_at: string }[] }

const workKey = (sim: string, ticket: string) => `work:${sim}/${ticket}`
export const loadWork = (sim: string, ticket: string): Work | null => JSON.parse(localStorage.getItem(workKey(sim, ticket)) ?? 'null')
export function saveWork(sim: string, ticket: string, patch: Partial<Work>) {
  const w = { query: '', memo: '', ...loadWork(sim, ticket), ...patch, at: new Date().toISOString() }
  localStorage.setItem(workKey(sim, ticket), JSON.stringify(w))
  return w
}

/** Upload every closed ticket in this browser to the account. */
export async function uploadProofs(entries: { sim: string; ticket: string; work: Work }[]) {
  if (!entries.length) return
  const { error } = await supabase!.from('proofs').upsert(
    entries.map((e) => ({ sim: e.sim, ticket: e.ticket, query: e.work.query.slice(0, 8000), memo: e.work.memo.slice(0, 8000), updated_at: e.work.at })),
    { onConflict: 'user_id,sim,ticket' })
  if (error) throw error
}

export async function getProfile(): Promise<Profile | null> {
  const { data, error } = await supabase!.from('profiles').select('slug, display_name, headline, published').maybeSingle()
  if (error) throw error
  return data
}

export async function saveProfile(p: Profile) {
  const { error } = await supabase!.from('profiles').upsert(p, { onConflict: 'user_id' })
  if (error) throw new Error(error.code === '23505' ? 'That link is taken. Try another.' : error.message)
}

export async function fetchPublicProof(slug: string): Promise<PublicProof | null> {
  const { data, error } = await supabase!.rpc('public_proof', { p_slug: slug })
  if (error) throw error
  return data
}
