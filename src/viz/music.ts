// Quiet background bed for lesson videos: a slow, generated pad (no audio files, no licensing).
// ponytail: four fixed chords on a loop; swap in a recorded track if one is ever licensed.
const CHORDS = [[220, 261.63, 329.63], [174.61, 220, 261.63], [261.63, 329.63, 392], [196, 246.94, 293.66]] // Am F C G
const BAR = 4 // seconds per chord
const LEVEL = 0.05

let ctx: AudioContext | null = null
let out: GainNode | null = null
let timer: ReturnType<typeof setInterval> | undefined

function chord(freqs: number[], at: number) {
  for (const f of freqs) for (const detune of [-4, 4]) {
    const o = ctx!.createOscillator(), g = ctx!.createGain()
    o.type = 'triangle'; o.frequency.value = f / 2; o.detune.value = detune
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(0.12, at + 1.2)
    g.gain.linearRampToValueAtTime(0, at + BAR + 1.5)
    o.connect(g).connect(out!)
    o.start(at); o.stop(at + BAR + 1.6)
  }
}

export function startMusic() {
  if (timer) return
  ctx ??= new AudioContext()
  void ctx.resume()
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900
  out = ctx.createGain(); out.gain.value = 0
  out.connect(lp).connect(ctx.destination)
  out.gain.linearRampToValueAtTime(LEVEL, ctx.currentTime + 2)
  let n = 0
  const tick = () => chord(CHORDS[n++ % CHORDS.length], ctx!.currentTime + 0.05)
  tick(); timer = setInterval(tick, BAR * 1000)
}

export function stopMusic() {
  clearInterval(timer); timer = undefined
  if (ctx && out) { const g = out; g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, 0.3); setTimeout(() => g.disconnect(), 1500) }
  out = null
}
