/// <reference lib="webworker" />
// Postgres lives here, off the UI thread, so a runaway query can't freeze the page:
// the UI can always terminate this worker and start a fresh one.
import type { PGlite } from '@electric-sql/pglite'
import { createDb, runSandboxed, runSql } from './db'
import { grade } from './grade'
import { DATASETS } from '../datasets'
import type { Req } from './pg'

const dbs = new Map<string, Promise<PGlite>>()
const get = (ds: string) => {
  if (!dbs.has(ds)) dbs.set(ds, createDb(DATASETS[ds].sql))
  return dbs.get(ds)!
}

async function handle(req: Req) {
  switch (req.op) {
    case 'raw': return runSql(await get(req.ds), req.sql)
    case 'sandboxed': return runSandboxed(await get(req.ds), req.sql)
    case 'grade': return grade(await get(req.ds), req.ex, req.sql)
    case 'reset': {
      const old = dbs.get(req.ds)
      dbs.delete(req.ds)
      await old?.then((db) => db.close()).catch(() => {})
      return null
    }
  }
}

// One request at a time: interleaving two BEGIN … ROLLBACK sandboxes on one connection would mix them.
let queue: Promise<unknown> = Promise.resolve()
self.onmessage = ({ data }: MessageEvent<{ id: number; req: Req }>) => {
  queue = queue.then(() =>
    handle(data.req).then(
      (result) => self.postMessage({ id: data.id, result }),
      (e: unknown) => self.postMessage({ id: data.id, error: (e as Error).message ?? String(e) }),
    ),
  )
}
