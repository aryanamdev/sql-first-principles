import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

// If this fails, a script changed after recording: run `npm run voice:record`.
test('every spoken line has a recorded clip', () => {
  execFileSync('node', ['scripts/voice.ts', 'lines'])
  const lines: { key: string; text: string }[] = JSON.parse(readFileSync('voice-lines.json', 'utf8'))
  const manifest = JSON.parse(readFileSync('public/voice/manifest.json', 'utf8'))
  const missing = lines.filter((l) => !manifest[l.key] || !existsSync(`public/voice/${manifest[l.key]}`))
  expect(missing.map((l) => l.text)).toEqual([])
})
