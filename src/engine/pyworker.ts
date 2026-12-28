/// <reference lib="webworker" />
// Python lives here, off the UI thread, so an endless loop can be stopped by ending the worker.
import { runPython } from './python'

const base = new URL(`${import.meta.env.BASE_URL}pyodide/`, self.location.origin).href
const ready = import(/* @vite-ignore */ `${base}pyodide.mjs`).then((m) => m.loadPyodide({ indexURL: base }))
ready.then(() => self.postMessage({ ready: true }), (e: unknown) => self.postMessage({ failed: String(e) }))
self.onmessage = async ({ data }: MessageEvent<{ code: string; tests?: string }>) => {
  try { self.postMessage({ result: runPython(await ready, data.code, data.tests) }) }
  catch (e) { self.postMessage({ result: { out: '', error: (e as Error).message } }) }
}
