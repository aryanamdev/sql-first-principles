// Narration for the video player.
// 1. Recorded clips (e.g. your own cloned voice) in public/voice/, listed in manifest.json by clipKey(text).
// 2. Otherwise the browser's speech synthesis, preferring an Indian-English voice.

/** Turn a caption into something that sounds right when read aloud. */
export function speakable(text: string) {
  return text
    .replace(/count\(\*\)/gi, 'count star')
    .replace(/<>|!=/g, ' not equal to ')
    .replace(/>=/g, ' greater than or equal to ').replace(/<=/g, ' less than or equal to ')
    .replace(/ > /g, ' greater than ').replace(/ < /g, ' less than ')
    .replace(/→/g, ', then ').replace(/×/g, ' times ').replace(/−/g, ' minus ')
    .replace(/::numeric/g, ' as numeric').replace(/\(\)/g, '')
    .replace(/[_`*]/g, ' ').replace(/'([^']*)'/g, '$1')
    .replace(/\s+/g, ' ').trim()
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
export const canSpeak = () => synth !== null

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = synth?.getVoices() ?? []
  const score = (v: SpeechSynthesisVoice) =>
    (v.lang.toLowerCase() === 'en-in' ? 100 : v.lang.toLowerCase().startsWith('en') ? 10 : 0)
    + (/india|ravi|heera|neerja|prabhat|veena|rishi/i.test(v.name) ? 50 : 0)
    + (/natural|neural|online|google/i.test(v.name) ? 5 : 0)
  return voices.filter((v) => v.lang.toLowerCase().startsWith('en')).sort((a, b) => score(b) - score(a))[0] ?? null
}

let audio: HTMLAudioElement | null = null

/** Speak a line; resolves when it finishes or is stopped. */
export async function speak(text: string, rate = 1): Promise<void> {
  stopSpeaking()
  const file = (await loadClips())[clipKey(text)]
  if (file) {
    return new Promise((resolve) => {
      audio = new Audio(`${import.meta.env.BASE_URL}voice/${file}`)
      audio.playbackRate = rate
      audio.onended = audio.onerror = audio.onpause = () => resolve()
      audio.play().catch(() => resolve())
    })
  }
  // Roughly how long the line takes to say, so pacing stays natural even without a voice.
  const estimate = (speakable(text).split(' ').length / 2.6) * 1000 / rate + 400
  if (!synth || !(await voicesReady())) return new Promise((r) => setTimeout(r, estimate))
  return new Promise((resolve) => {
    let done = false
    const finish = () => { if (!done) { done = true; clearTimeout(safety); resolve() } }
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
  if (Object.keys(await loadClips()).length) return 'recorded narration'
  return (await voicesReady()) ? pickVoice()?.name ?? null : null
}

export function stopSpeaking() {
  synth?.cancel()
  if (audio) { audio.onpause = null; audio.pause(); audio = null }
}
