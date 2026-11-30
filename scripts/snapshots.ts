// Prebuild step: seed every dataset once and save Postgres's data directory as a tarball in public/snapshots/.
// The app loads these in well under a second instead of re-running ~4 s of seed SQL in the browser.
// Runs with Node 24's built-in TypeScript support: `node scripts/snapshots.ts`.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createDb, seedHash } from '../src/engine/db.ts'

const src = new URL('../src/datasets/', import.meta.url)
const out = new URL('../public/snapshots/', import.meta.url)
mkdirSync(out, { recursive: true })

const names = readdirSync(src).filter((f) => f.endsWith('.sql')).map((f) => f.replace(/\.sql$/, ''))
const manifest: Record<string, string> = {}
await Promise.all(names.map(async (ds) => {
  const t = Date.now()
  const seed = readFileSync(new URL(`${ds}.sql`, src), 'utf8')
  manifest[ds] = await seedHash(seed)
  const db = await createDb(seed)
  // Drop the write-ahead log of the seed's inserts (about half the download): the data is already in the
  // table files after a checkpoint, and with recycling off, switched-out WAL segments are deleted, not kept.
  for (const q of ['SET wal_recycle = off', 'CHECKPOINT', 'SELECT pg_switch_wal()', 'CHECKPOINT', 'SELECT pg_switch_wal()', 'CHECKPOINT']) await db.exec(q)
  const tar = await db.dumpDataDir('gzip')
  await db.close()
  writeFileSync(new URL(`${ds}.tar.gz`, out), new Uint8Array(await tar.arrayBuffer()))
  console.log(`snapshot ${ds}: ${(tar.size / 1e6).toFixed(1)} MB in ${Date.now() - t} ms`)
}))
writeFileSync(new URL('manifest.json', out), JSON.stringify(manifest, null, 2))
