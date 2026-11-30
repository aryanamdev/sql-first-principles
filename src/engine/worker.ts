/// <reference lib="webworker" />
// Postgres lives here, off the UI thread, so a runaway query can't freeze the page:
// the UI can always terminate this worker and start a fresh one.
import type { PGlite } from '@electric-sql/pglite'
import { createDb, loadDb, runSandboxed, runSql, seedHash } from './db'
import { grade } from './grade'
import { DATASETS } from '../datasets'
import type { Req } from './pg'

// Prebuilt snapshots (scripts/snapshots.ts) load in about a second; seeding from SQL is the fallback.
const base = `${import.meta.env.BASE_URL}snapshots/`
let manifest: Promise<Record<string, string>> | null = null
async function open(ds: string): Promise<PGlite> {
  const seed = DATASETS[ds].sql
  try {
    manifest ??= fetch(base + 'manifest.json').then((r) => (r.ok ? r.json() : {}))
    if ((await manifest)[ds] === (await seedHash(seed))) {
      const res = await fetch(`${base}${ds}.tar.gz`)
      if (res.ok) return await loadDb(await res.arrayBuffer())
    }
  } catch {
    // missing or stale snapshot (e.g. in dev after editing a seed): fall through
  }
  return createDb(seed)
}

const dbs = new Map<string, Promise<PGlite>>()
const get = (ds: string) => {
  if (!dbs.has(ds)) dbs.set(ds, open(ds))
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
