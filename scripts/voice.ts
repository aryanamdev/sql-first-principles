// Narration clips for every lesson video.
//   node scripts/voice.ts lines        → list every line the videos speak (voice-lines.json) with a cost estimate
//   node scripts/voice.ts elevenlabs   → record missing lines with your cloned voice into public/voice/
//                                        needs ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in the environment
// The player plays public/voice/<key>.mp3 when manifest.json lists it, and falls back to browser speech otherwise.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { parse } from 'yaml'
import { LEVELS, loadLessons } from '../src/content.ts'
import { compile } from '../src/viz/compile.ts'
import { checkpointPrompt, conceptIntro, introFrames, narrationLine, outroFrames } from '../src/narration.ts'
import { COURSES } from '../src/catalog.ts'
import { clipKey, speakable } from '../src/viz/voice.ts'

const root = new URL('../', import.meta.url)
const files: Record<string, string> = {}
for (const dir of readdirSync(new URL('content/', root)))
  for (const f of readdirSync(new URL(`content/${dir}/`, root))) files[`/content/${dir}/${f}`] = readFileSync(new URL(`content/${dir}/${f}`, root), 'utf8')

const lines = new Map<string, string>()
const add = (text: string) => { if (text.trim()) lines.set(clipKey(text), speakable(text)) }
for (const l of loadLessons(files)) {
  introFrames(l, LEVELS[l.level]).forEach((f) => add(narrationLine(f)))
  for (const m of (l.body + '\n' + l.gotcha).matchAll(/```viz\n([\s\S]*?)```/g)) compile(parse(m[1])).forEach((f) => add(narrationLine(f)))
  if (l.predict) add(checkpointPrompt(l.predict.question))
  outroFrames(l).forEach((f) => add(narrationLine(f)))
}
// Concept courses (learn/<course>/*.md): intro card, why/how/recap beats.
for (const course of readdirSync(new URL('learn/', root))) {
  const c = COURSES.find((x) => x.slug === course)
  if (!c) continue
  for (const f of readdirSync(new URL(`learn/${course}/`, root))) {
    const fm = readFileSync(new URL(`learn/${course}/${f}`, root), 'utf8').match(/^---\n([\s\S]*?)\n---\n/)
    const l = parse(fm![1])
    if (!l.video) continue
    conceptIntro(l, c.title, l.module, c.syllabus[l.module]?.title ?? '').forEach((fr) => add(narrationLine(fr)))
    outroFrames(l).forEach((fr) => add(narrationLine(fr)))
  }
}

const out = new URL('public/voice/', root)
const manifestFile = new URL('manifest.json', out)
const manifest: Record<string, string> = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')) : {}
const chars = [...lines.values()].reduce((n, t) => n + t.length, 0)

const mode = process.argv[2]
if (mode === 'lines') {
  writeFileSync(new URL('voice-lines.json', root), JSON.stringify([...lines].map(([key, text]) => ({ key, text })), null, 2))
  console.log(`${lines.size} lines, ${chars.toLocaleString()} characters (${Object.keys(manifest).length} already recorded) → voice-lines.json`)
} else if (mode === 'elevenlabs') {
  const key = process.env.ELEVENLABS_API_KEY, voice = process.env.ELEVENLABS_VOICE_ID
  if (!key || !voice) { console.error('Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID first.'); process.exit(1) }
  mkdirSync(out, { recursive: true })
  let done = 0
  for (const [k, text] of lines) {
    if (manifest[k]) continue
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2', voice_settings: { stability: 0.55, similarity_boost: 0.85, style: 0.15 } }),
    })
    if (!res.ok) { console.error(`stopped at line ${k}: ${res.status} ${await res.text()}`); break }
    writeFileSync(new URL(`${k}.mp3`, out), new Uint8Array(await res.arrayBuffer()))
    manifest[k] = `${k}.mp3`
    writeFileSync(manifestFile, JSON.stringify(manifest, null, 2)) // after every clip, so a rerun resumes
    if (++done % 25 === 0) console.log(`${done} recorded…`)
  }
  console.log(`done: ${done} new clips, ${Object.keys(manifest).length}/${lines.size} total`)
} else {
  console.log('usage: node scripts/voice.ts lines | elevenlabs')
}
