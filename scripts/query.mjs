// Query a dataset from the terminal while writing lessons:
//   node scripts/query.mjs rides "SELECT count(*) FROM trips" "SELECT …"
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'

const [ds, ...queries] = process.argv.slice(2)
const db = new PGlite()
await db.exec(readFileSync(new URL(`../src/datasets/${ds}.sql`, import.meta.url), 'utf8'))
for (const q of queries) {
  try {
    const r = await db.query(q, [], { rowMode: 'array' })
    console.log('> ' + q.replace(/\s+/g, ' ').slice(0, 140))
    console.log(r.fields.map((f) => f.name).join(' | '))
    for (const row of r.rows.slice(0, 40)) console.log(row.map((v) => (v instanceof Date ? v.toISOString() : typeof v === 'object' && v ? JSON.stringify(v) : v)).join(' | '))
    if (r.rows.length > 40) console.log(`… ${r.rows.length} rows`)
  } catch (e) {
    console.log('ERR ' + e.message)
  }
}
