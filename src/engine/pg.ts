// UI-side client for the Postgres worker. Every call is a message; stop() kills the worker mid-query.
import type { Result } from './db'
import type { Exercise, Grade } from './grade'

export type Req =
  | { op: 'raw'; ds: string; sql: string } // sandbox mode: changes persist
  | { op: 'sandboxed'; ds: string; sql: string } // lessons: always rolled back
  | { op: 'grade'; ds: string; ex: Exercise; sql: string }
  | { op: 'reset'; ds: string }

let worker: Worker | null = null
let seq = 0
const pending = new Map<number, { resolve: (v: never) => void; reject: (e: Error) => void }>()

function start() {
  const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  w.onmessage = ({ data }) => {
    const p = pending.get(data.id)
    pending.delete(data.id)
    if (data.error !== undefined) p?.reject(new Error(data.error))
    else p?.resolve(data.result as never)
  }
  return w
}

function call<T>(req: Req): Promise<T> {
  worker ??= start()
  const id = ++seq
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve, reject })
    worker!.postMessage({ id, req })
  })
}

export const STOPPED = 'Query stopped.'

export const pg = {
  raw: (ds: string, sql: string) => call<Result>({ op: 'raw', ds, sql }),
  sandboxed: (ds: string, sql: string) => call<Result>({ op: 'sandboxed', ds, sql }),
  grade: (ds: string, ex: Exercise, sql: string) => call<Grade>({ op: 'grade', ds, ex, sql }),
  reset: (ds: string) => call<null>({ op: 'reset', ds }),
  /** Kill Postgres mid-query. Every dataset reloads on next use. */
  stop() {
    worker?.terminate()
    worker = null
    for (const p of pending.values()) p.reject(new Error(STOPPED))
    pending.clear()
  },
}
