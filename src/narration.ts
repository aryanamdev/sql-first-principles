// Everything a lesson video says, in one place: used by the player and by scripts/voice.ts (which records clips).
// No relative value imports, so Node can run it directly for the voice script.
import type { Frame } from './viz/compile'
import type { Beat, VideoScript } from './content'

type LessonLike = { level: number; title: string; body: string; keyidea: string[]; predict?: { question: string }; video?: VideoScript }

const beat = (kicker: string) => (b: Beat): Frame => ({ caption: b.say, say: b.say, tables: [], text: { kicker, title: b.show, code: b.code, lines: b.points, reveal: true } })

export const plain = (s: string) => s.replace(/\*\*|`|\*|(?<!\w)_|_(?!\w)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')

const firstSentence = (md: string) =>
  plain(md.split(/\n\s*\n/).find((p) => p.trim() && !p.startsWith('#') && !p.startsWith('```')) ?? '').split(/(?<=[.?!])\s/)[0]

/** Title card: the lesson's "why" in one sentence. */
export function introFrames(l: LessonLike, levelName: string): Frame[] {
  const card: Frame = { caption: '', tables: [], text: { kicker: `Level ${l.level} · ${levelName}`, title: l.title } }
  if (l.video) return [{ ...card, say: '' }, ...l.video.why.map(beat('Why'))]
  const why = l.body.split(/^## /m).find((s) => s.startsWith('Why') || s.startsWith('The scenario'))?.replace(/^.*\n/, '') ?? ''
  return [{ caption: firstSentence(why) || l.title, tables: [], text: { kicker: `Level ${l.level} · ${levelName}`, title: l.title } }]
}

/** Title card (held for a moment, silent: the lecture opens on its first real line) for a concept-course lesson, then its "why" beats. */
export function conceptIntro(l: { title: string; video?: VideoScript }, course: string, module: number): Frame[] {
  const card: Frame = { caption: '', say: '', tables: [], text: { kicker: `${course}, module ${module + 1}`, title: l.title } }
  return [card, ...(l.video?.why ?? []).map(beat('Why'))]
}

/** Closing cards: key ideas revealed one at a time. */
export function outroFrames(l: Pick<LessonLike, 'keyidea' | 'video'>): Frame[] {
  const how = (l.video?.how ?? []).map(beat('How'))
  if (l.video?.recap) return [...how, ...l.video.recap.map(beat('Remember'))]
  const ideas = l.keyidea.map(plain)
  return [...how, ...ideas.map((idea, i) => ({ caption: idea, tables: [], text: { kicker: 'Remember', title: 'Key ideas', lines: ideas.slice(0, i + 1) } }))]
}

export const checkpointPrompt = (question: string) => `Okay, your turn. ${plain(question)} Take a second, make your guess, and then check it.`

/** Rough running time in minutes, from the words actually spoken. */
export const videoMinutes = (frames: Frame[]) => Math.max(1, Math.round(frames.reduce((n, f) => n + narrationLine(f).split(/\s+/).length, 0) / 150))

/** The exact line spoken for a frame (clips are keyed by this text). */
export const narrationLine = (f: Frame) =>
  f.say ?? (f.text && !f.text.lines ? [f.text.kicker, f.text.title, f.caption].filter(Boolean).join('. ') : f.caption)
