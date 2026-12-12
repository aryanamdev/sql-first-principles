// Everything a lesson video says, in one place: used by the player and by scripts/voice.ts (which records clips).
// No relative value imports, so Node can run it directly for the voice script.
import type { Frame } from './viz/compile'

type LessonLike = { level: number; title: string; body: string; keyidea: string[]; predict?: { question: string } }

export const plain = (s: string) => s.replace(/\*\*|`|\*|_/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')

const firstSentence = (md: string) =>
  plain(md.split(/\n\s*\n/).find((p) => p.trim() && !p.startsWith('#') && !p.startsWith('```')) ?? '').split(/(?<=[.?!])\s/)[0]

/** Title card: the lesson's "why" in one sentence. */
export function introFrames(l: LessonLike, levelName: string): Frame[] {
  const why = l.body.split(/^## /m).find((s) => s.startsWith('Why') || s.startsWith('The scenario'))?.replace(/^.*\n/, '') ?? ''
  return [{ caption: firstSentence(why) || l.title, tables: [], text: { kicker: `Level ${l.level} · ${levelName}`, title: l.title } }]
}

/** Closing cards: key ideas revealed one at a time. */
export function outroFrames(l: LessonLike): Frame[] {
  const ideas = l.keyidea.map(plain)
  return ideas.map((idea, i) => ({ caption: idea, tables: [], text: { kicker: 'Remember', title: 'Key ideas', lines: ideas.slice(0, i + 1) } }))
}

export const checkpointPrompt = (question: string) => `Your turn. ${plain(question)} Make your prediction, check it, then continue.`

/** The exact line spoken for a frame (clips are keyed by this text). */
export const narrationLine = (f: Frame) =>
  f.text && !f.text.lines ? [f.text.kicker, f.text.title, f.caption].filter(Boolean).join('. ') : f.caption
