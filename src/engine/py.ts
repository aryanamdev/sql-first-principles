import type { PyResult } from './python'

const LIMIT = 10_000 // ms a program may run once Python has loaded
let worker: Worker | null = null
let ready: Promise<void> | null = null

function start() {
  if (worker) return ready!
  const w = (worker = new Worker(new URL('./pyworker.ts', import.meta.url), { type: 'module' }))
  ready = new Promise((resolve, reject) => {
    const fail = (msg: string) => { stop(); reject(new Error(`Python could not load. Check your connection and try again. (${msg})`)) }
    w.addEventListener('message', ({ data }) => { if (data.ready) resolve(); if (data.failed) fail(data.failed) })
    w.addEventListener('error', (e) => fail(e.message))
  })
  return ready
}
function stop() { worker?.terminate(); worker = null; ready = null }

/** Run code, optionally followed by hidden checks. The first call downloads Python (about 5 MB compressed). */
export async function python(code: string, tests?: string): Promise<PyResult> {
  await start()
  const w = worker!
  return new Promise((resolve) => {
    const t = setTimeout(() => { stop(); resolve({ out: '', error: 'Stopped after 10 seconds. Either a loop never ends, or this way takes far too many steps.' }) }, LIMIT)
    w.onmessage = ({ data }) => { if (data.result) { clearTimeout(t); resolve(data.result) } }
    w.postMessage({ code, tests })
  })
}
