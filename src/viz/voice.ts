// Narration for the video player.
// 1. Recorded clips (e.g. your own cloned voice) in public/voice/, listed in manifest.json by clipKey(text).
// 2. Otherwise the browser's speech synthesis, preferring an Indian-English voice.

/** Turn a caption into something that sounds right when read aloud. */
export function speakable(text: string) {
  return text
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')
    .replace(/count\(\*\)/gi, 'count star')
    .replace(/<>|!=/g, ' not equal to ')
    .replace(/>=/g, ' greater than or equal to ').replace(/<=/g, ' less than or equal to ')
    .replace(/ > /g, ' greater than ').replace(/ < /g, ' less than ')
    .replace(/→/g, ', then ').replace(/×/g, ' times ').replace(/−/g, ' minus ')
    .replace(/::numeric/g, ' as numeric').replace(/\(\)/g, '')
    .replace(/[_`*]/g, ' ')
    // Unquote 'values', but leave the apostrophes in it's, don't and column's alone.
    .replace(/(^|[^\w])'([^']*)'(?!\w)/g, '$1$2')
    .replace(/\s+/g, ' ').replace(/ ([,.;:?!])/g, '$1').trim()
}

/** Stable key for a narration line (FNV-1a), shared with the clip generator script. */
export function clipKey(text: string) {
  let h = 0x811c9dc5
  for (const ch of speakable(text)) { h ^= ch.codePointAt(0)!; h = Math.imul(h, 0x01000193) >>> 0 }
  return h.toString(16).padStart(8, '0')
}

let clips: Promise<Record<string, string>> | null = null
async function fetchClips(): Promise<Record<string, string>> {
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}voice/manifest.json`)
    return r.ok && r.headers.get('content-type')?.includes('json') ? await r.json() : {}
  } catch { return {} }
}
const loadClips = () => (clips ??= fetchClips())

const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null
export const canSpeak = () => synth !== null || typeof Audio !== 'undefined' // recorded clips need no speech engine

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = synth?.getVoices() ?? []
  const score = (v: SpeechSynthesisVoice) =>
    (v.lang.toLowerCase() === 'en-in' ? 100 : v.lang.toLowerCase().startsWith('en') ? 10 : 0)
    + (/india|ravi|heera|neerja|prabhat|veena|rishi/i.test(v.name) ? 50 : 0)
    + (/natural|neural|online|google/i.test(v.name) ? 5 : 0)
  return voices.filter((v) => v.lang.toLowerCase().startsWith('en')).sort((a, b) => score(b) - score(a))[0] ?? null
}

let audio: HTMLAudioElement | null = null
let playing = '' // text of the clip in `audio`
let paused: { text: string; at: number } | null = null // where the last clip was interrupted, so pause/resume doesn't restart it

const clipUrl = async (text: string) => {
  const file = (await loadClips())[clipKey(text)]
  return file ? `${import.meta.env.BASE_URL}voice/${file}` : null
}

/** Fetch the next line early so there is no gap between scenes. */
export async function preload(text: string) {
  const url = text && (await clipUrl(text))
  if (url) { const a = new Audio(url); a.preload = 'auto' }
}

/** Speak a line; resolves when it finishes or is stopped. `onProgress` gets 0..1 as it plays. */
export async function speak(text: string, rate = 1, onProgress?: (p: number) => void): Promise<void> {
  stopSpeaking()
  if (!text.trim()) return
  const mine = (turn = {})
  const url = await clipUrl(text)
  if (turn !== mine) return // something else started, or we were stopped, while the manifest loaded
  if (url) {
    return new Promise((resolve) => {
      const a = (audio = new Audio(url))
      playing = text
      a.playbackRate = rate
      if (paused?.text === text) a.currentTime = paused.at
      paused = null
      a.ontimeupdate = () => { if (a.duration) onProgress?.(a.currentTime / a.duration) }
      a.onended = () => { if (audio === a) audio = null; onProgress?.(1); resolve() }
      a.onerror = a.onpause = () => { if (!a.ended) resolve() }
      a.play().catch(() => resolve())
    })
  }
  // Roughly how long the line takes to say, so pacing stays natural even without a voice.
  const estimate = (speakable(text).split(' ').length / 2.6) * 1000 / rate + 400
  const started = Date.now()
  const tick = setInterval(() => onProgress?.(Math.min(1, (Date.now() - started) / estimate)), 250)
  if (!synth || !(await voicesReady())) return new Promise((r) => setTimeout(() => { clearInterval(tick); r() }, estimate))
  return new Promise((resolve) => {
    let done = false
    const finish = () => { if (!done) { done = true; clearInterval(tick); clearTimeout(safety); resolve() } }
    // Some engines never fire onend (or never start): don't let the video stall.
    const safety = setTimeout(finish, estimate * 1.8 + 1500)
    const u = new SpeechSynthesisUtterance(speakable(text))
    const v = pickVoice()
    if (v) { u.voice = v; u.lang = v.lang } else u.lang = 'en-IN'
    u.rate = 0.98 * rate
    u.onend = u.onerror = finish
    synth.speak(u)
  })
}

/** Voices load asynchronously; wait briefly for them. False means this browser has none. */
function voicesReady(): Promise<boolean> {
  if (!synth) return Promise.resolve(false)
  if (synth.getVoices().length) return Promise.resolve(true)
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(synth.getVoices().length > 0), 600)
    synth.addEventListener('voiceschanged', () => { clearTimeout(t); resolve(synth.getVoices().length > 0) }, { once: true })
  })
}

/** The voice narration will use, for display ("Narrated by …"). */
export async function narratorName() {
  if (Object.keys(await loadClips()).length) return 'recorded'
  return (await voicesReady()) ? pickVoice()?.name ?? null : null
}

let turn: object = {}
export function stopSpeaking() {
  turn = {}
  synth?.cancel()
  if (audio) { paused = { text: playing, at: audio.currentTime }; audio.onpause = audio.ontimeupdate = null; audio.pause(); audio = null }
}
