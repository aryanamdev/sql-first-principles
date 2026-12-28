// Animated explainers: each diagram type turns a tiny, hand-written example into a list of frames.
// A frame is just tables whose rows carry a state (active, match, new, dropped…); the player animates
// between frames with CSS. Pure functions, so tests can check what every diagram shows.

export type Val = string | number | boolean | null
export type RowState = 'idle' | 'active' | 'match' | 'new' | 'kept' | 'dropped' | 'dim'
export type VRow = { id: string; cells: Val[]; state?: RowState; tag?: string; group?: number }
export type VTable = { title: string; cols: string[]; rows: VRow[] }
// A frame shows tables, or (for video title/summary cards) a text card.
export type Frame = { caption: string; tables: VTable[]; text?: { kicker?: string; title: string; lines?: string[]; reveal?: boolean; code?: string }; checkpoint?: boolean; say?: string }

type T = { name: string; cols: string[]; rows: Val[][] }

export type Spec =
  | { type: 'join'; kind?: 'inner' | 'left' | 'full' | 'cross'; left: T; right: T; on?: [string, string] }
  | { type: 'filter'; table: T; condition: string; results: (boolean | null)[] }
  | { type: 'groupby'; table: T; by: string; agg: string; having?: { label: string; keep: (number | string)[] } }
  | { type: 'window'; table: T; partition?: string; order: string; func: string; frame?: 'all' | 'running' | number; as?: string }
  | { type: 'union'; all?: boolean; top: T; bottom: T }
  | { type: 'timeline'; lanes: string[]; value?: string; steps: { lane: number; text: string; value?: Val; bad?: boolean }[] }
  | { type: 'pipeline'; steps: [string, string][]; title?: string; intro?: string; cols?: [string, string] }
  | { type: 'steps'; steps: { caption: string; say?: string; tables: (T & { highlight?: number[]; dim?: number[]; drop?: number[] })[] }[] }

// What the narrator says over a diagram. The caption on screen stays exact; this is how a teacher would talk you through it.
const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const n2w = (n: number) => words[n] ?? String(n)
const pick = (lines: string[], i: number) => lines[i % lines.length]

const fmt = (v: Val) => (v === null ? 'NULL' : String(v))
const tbl = (t: T, prefix: string, state: (i: number) => Partial<VRow> = () => ({})): VTable => ({
  title: t.name, cols: t.cols, rows: t.rows.map((cells, i) => ({ id: `${prefix}${i}`, cells, state: 'idle', ...state(i) })),
})
const col = (t: T, name: string) => {
  const i = t.cols.indexOf(name)
  if (i < 0) throw new Error(`"${name}" is not a column of ${t.name} (${t.cols.join(', ')})`)
  return i
}
const eq = (a: Val, b: Val) => a !== null && b !== null && String(a) === String(b)
const round2 = (n: number) => Math.round(n * 100) / 100

function join(s: Extract<Spec, { type: 'join' }>): Frame[] {
  const kind = s.kind ?? 'inner'
  const [lc, rc] = kind === 'cross' ? [-1, -1] : [col(s.left, s.on![0]), col(s.right, s.on![1])]
  const outCols = [...s.left.cols.map((c) => `${s.left.name}.${c}`), ...s.right.cols.map((c) => `${s.right.name}.${c}`)]
  const nulls = (n: number) => Array<Val>(n).fill(null)
  const out: VRow[] = []
  const usedRight = new Set<number>()
  const frame = (caption: string, say: string, li = -1, matches: number[] = [], leftState: (i: number) => RowState = () => 'idle'): Frame => ({
    caption, say,
    tables: [
      tbl(s.left, 'l', (i) => ({ state: i === li ? 'active' : leftState(i) })),
      tbl(s.right, 'r', (i) => ({ state: matches.includes(i) ? 'match' : 'idle' })),
      { title: 'result', cols: outCols, rows: out.map((r) => ({ ...r })) },
    ],
  })
  const how = kind === 'cross' ? 'every pairing' : `${s.left.name}.${s.on![0]} = ${s.right.name}.${s.on![1]}`
  const frames = [frame(`${kind.toUpperCase()} JOIN: for each ${s.left.name} row, find ${s.right.name} rows where ${how}.`, kind === 'cross' ? 'Here are two small tables. A cross join has no matching rule at all. It simply pairs everything with everything.' : 'Here are two small tables. The database takes the rows on the left one at a time, and goes looking for partners on the right.')]
  s.left.rows.forEach((lrow, li) => {
    out.forEach((r) => (r.state = 'idle'))
    const matches = s.right.rows.map((rrow, ri) => (kind === 'cross' || eq(lrow[lc], rrow[rc]) ? ri : -1)).filter((i) => i >= 0)
    matches.forEach((ri) => { usedRight.add(ri); out.push({ id: `o${li}-${ri}`, cells: [...lrow, ...s.right.rows[ri]], state: 'new' }) })
    let caption: string, say: string
    if (matches.length) say = kind === 'cross' ? pick(['Take the first row on the left, and pair it with every row on the right.', 'Now the next row does exactly the same thing.', 'And again. You can see how quickly this multiplies.'], li)
      : matches.length === 1 ? pick(['This row finds exactly one partner, so we get one row out.', 'One partner again. One row out.', 'Same story here. One match, one row.'], li)
        : `Now look closely. This row has ${n2w(matches.length)} partners, so it comes out ${matches.length === 2 ? 'twice' : `${n2w(matches.length)} times`}.`
    else if (kind === 'left' || kind === 'full') say = 'Nobody on the right matches this one. But this join keeps it anyway, and fills the empty side with nulls.'
    else say = 'And this one finds nobody. So it just quietly disappears from the result.'
    if (matches.length) caption = `${s.left.name} row ${fmt(lrow[0])}: ${matches.length} match${matches.length > 1 ? 'es' : ''} → ${matches.length} result row${matches.length > 1 ? 's' : ''}.`
    else if (kind === 'left' || kind === 'full') {
      out.push({ id: `o${li}-x`, cells: [...lrow, ...nulls(s.right.cols.length)], state: 'new', tag: 'no match' })
      caption = `${s.left.name} row ${fmt(lrow[0])}: no match. ${kind.toUpperCase()} JOIN keeps it anyway, padded with NULLs.`
    } else caption = `${s.left.name} row ${fmt(lrow[0])}: no match → it disappears from the result.`
    frames.push(frame(caption, say, li, matches))
  })
  if (kind === 'full') {
    out.forEach((r) => (r.state = 'idle'))
    const orphans = s.right.rows.map((_, i) => i).filter((i) => !usedRight.has(i))
    orphans.forEach((ri) => out.push({ id: `ox-${ri}`, cells: [...nulls(s.left.cols.length), ...s.right.rows[ri]], state: 'new', tag: 'no match' }))
    frames.push(frame(orphans.length ? `${s.right.name} rows nobody matched are kept too, with NULLs on the left.` : `Every ${s.right.name} row was matched.`, orphans.length ? 'And then a full join does one more thing. The rows on the right that nobody asked for are kept too.' : 'Every row on the right found a partner, so there is nothing left over.', -1, orphans))
  }
  out.forEach((r) => (r.state = 'idle'))
  frames.push(frame(`Result: ${out.length} row${out.length === 1 ? '' : 's'}. Each row is one matched pair${kind === 'left' || kind === 'full' ? ' (or an unmatched row padded with NULLs)' : ''}.`, `So we end up with ${n2w(out.length)} ${out.length === 1 ? 'row' : 'rows'}. Before you run any join, try to guess that number. It is the best habit you can build.`))
  return frames
}

function filter(s: Extract<Spec, { type: 'filter' }>): Frame[] {
  const label = (r: boolean | null) => (r === null ? 'unknown' : r ? 'true' : 'false')
  const frames: Frame[] = [{ caption: `WHERE ${s.condition}: ask every row the same question.`, say: 'Watch what the filter does. It walks down the table and asks every single row the same yes or no question.', tables: [tbl(s.table, 'f')] }]
  s.table.rows.forEach((row, i) => frames.push({
    caption: `Row ${fmt(row[0])}: ${s.condition} is ${label(s.results[i]).toUpperCase()}.${s.results[i] === null ? ' (A NULL in a comparison makes it unknown.)' : ''}`,
    say: s.results[i] === null ? 'There is a null in this one. So the answer is not yes, and it is not no. It is, we do not know.' : s.results[i] ? pick(['This row says yes.', 'Yes again.', 'Yes. This one is in.'], i) : pick(['This one says no.', 'No.', 'Nope, not this one.'], i),
    tables: [tbl(s.table, 'f', (j) => ({ state: j === i ? 'active' : 'idle', tag: j <= i ? label(s.results[j]) : undefined }))],
  }))
  const kept = s.results.filter((r) => r === true).length
  frames.push({
    caption: `WHERE keeps only TRUE rows: ${kept} of ${s.table.rows.length} survive. FALSE and UNKNOWN are both dropped.`,
    say: s.results.includes(null) ? `And here is the rule to hold on to. Only a clear yes survives. No, and we do not know, are both thrown away. That leaves ${n2w(kept)}.` : `Only the rows that said yes survive. That leaves ${n2w(kept)}.`,
    tables: [tbl(s.table, 'f', (j) => ({ state: s.results[j] === true ? 'kept' : 'dropped', tag: label(s.results[j]) }))],
  })
  return frames
}

function aggregate(agg: string, rows: Val[][], t: T): { label: string; value: (rows: Val[][]) => number } {
  const [fn, c] = agg.split(':')
  if (fn === 'count') return { label: 'count(*)', value: (rs) => rs.length }
  const i = col(t, c)
  const nums = (rs: Val[][]) => rs.map((r) => r[i]).filter((v) => v !== null).map(Number)
  if (fn === 'sum') return { label: `sum(${c})`, value: (rs) => round2(nums(rs).reduce((a, b) => a + b, 0)) }
  if (fn === 'avg') return { label: `avg(${c})`, value: (rs) => round2(nums(rs).reduce((a, b) => a + b, 0) / nums(rs).length) }
  if (fn === 'max') return { label: `max(${c})`, value: (rs) => Math.max(...nums(rs)) }
  void rows
  throw new Error(`unknown aggregate "${agg}" (use count, sum:col, avg:col, max:col)`)
}

function groupby(s: Extract<Spec, { type: 'groupby' }>): Frame[] {
  const k = col(s.table, s.by)
  const keys = [...new Set(s.table.rows.map((r) => fmt(r[k])))]
  const group = (r: Val[]) => keys.indexOf(fmt(r[k]))
  const a = aggregate(s.agg, s.table.rows, s.table)
  const sorted = s.table.rows.map((cells, i) => ({ cells, i })).sort((x, y) => group(x.cells) - group(y.cells))
  const buckets = keys.map((key) => s.table.rows.filter((r) => fmt(r[k]) === key))
  const result = (state: (key: string) => RowState): VTable => ({
    title: 'result', cols: [s.by, a.label],
    rows: keys.map((key, g) => ({ id: `g${g}`, cells: [buckets[g][0][k], a.value(buckets[g])], group: g, state: state(key) })),
  })
  const frames: Frame[] = [
    { caption: `GROUP BY ${s.by}: rows will be sorted into one bucket per ${s.by} value.`, say: 'Think of sorting laundry. We are about to put every row into a pile, based on one column.', tables: [tbl(s.table, 'g')] },
    { caption: `Colour = bucket. ${keys.length} different ${s.by} values → ${keys.length} buckets.`, say: `There are ${n2w(keys.length)} different values here, so there will be ${n2w(keys.length)} piles.`, tables: [tbl(s.table, 'g', (i) => ({ group: group(s.table.rows[i]) }))] },
    { caption: 'Rows move into their buckets.', say: 'And the rows slide over to join their own kind.', tables: [{ ...s.table, title: s.table.name, rows: sorted.map(({ cells, i }) => ({ id: `g${i}`, cells, group: group(cells), state: 'idle' })) }] },
    { caption: `${a.label} squashes each bucket into ONE row.`, say: 'Now the important part. Each pile gets squashed down into a single row. The details are gone, and only the summary is left.', tables: [{ ...s.table, title: s.table.name, rows: sorted.map(({ cells, i }) => ({ id: `g${i}`, cells, group: group(cells), state: 'dim' })) }, result(() => 'new')] },
  ]
  if (s.having) {
    const keep = s.having.keep.map(String)
    frames.push({ caption: `HAVING ${s.having.label}: judges whole buckets, after grouping.`, say: 'And then having looks at the finished piles, and decides which whole piles get to stay.', tables: [result((key) => (keep.includes(key) ? 'kept' : 'dropped'))] })
  }
  return frames
}

function windowFn(s: Extract<Spec, { type: 'window' }>): Frame[] {
  const p = s.partition ? col(s.table, s.partition) : -1
  const [orderCol, dir] = s.order.split(/\s+/)
  const o = col(s.table, orderCol)
  const sign = dir?.toLowerCase() === 'desc' ? -1 : 1
  const keys = p < 0 ? ['all'] : [...new Set(s.table.rows.map((r) => fmt(r[p])))]
  const part = (r: Val[]) => (p < 0 ? 0 : keys.indexOf(fmt(r[p])))
  const ord = (a: Val, b: Val) => sign * (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b)))
  const rows = s.table.rows.map((cells, i) => ({ cells, i })).sort((x, y) => part(x.cells) - part(y.cells) || ord(x.cells[o], y.cells[o]))
  const [fn, c] = s.func.split(':')
  const label = s.as ?? `${fn}(${c ?? ''})`
  const frameOf = (idx: number) => {
    const mine = rows.map((r, j) => ({ ...r, j })).filter((r) => part(r.cells) === part(rows[idx].cells))
    const pos = mine.findIndex((r) => r.j === idx)
    const f = s.frame ?? (['sum', 'avg', 'count', 'max'].includes(fn) ? 'all' : 'running')
    if (fn === 'lag') return pos > 0 ? [mine[pos - 1]] : []
    if (f === 'all') return mine
    if (f === 'running') return mine.slice(0, pos + 1)
    return mine.slice(Math.max(0, pos - f), pos + 1)
  }
  const value = (idx: number): Val => {
    const fr = frameOf(idx)
    const mine = rows.filter((r) => part(r.cells) === part(rows[idx].cells))
    const pos = mine.findIndex((r) => r === rows[idx])
    if (fn === 'row_number') return pos + 1
    if (fn === 'rank' || fn === 'dense_rank') {
      const v = rows[idx].cells[o]
      if (fn === 'rank') return mine.findIndex((r) => ord(r.cells[o], v) === 0) + 1
      return new Set(mine.slice(0, pos + 1).map((r) => fmt(r.cells[o]))).size
    }
    const ci = c ? col(s.table, c) : -1
    if (fn === 'lag') return fr.length ? fr[0].cells[ci] : null
    const nums = fr.map((r) => Number(r.cells[ci]))
    if (fn === 'sum') return round2(nums.reduce((a, b) => a + b, 0))
    if (fn === 'avg') return round2(nums.reduce((a, b) => a + b, 0) / nums.length)
    if (fn === 'count') return fr.length
    throw new Error(`unknown window function "${s.func}"`)
  }
  const values = rows.map((_, i) => value(i))
  const table = (cur: number, known: number): VTable => {
    const inFrame = new Set(cur >= 0 ? frameOf(cur).map((r) => r.j ?? rows.indexOf(r)) : [])
    return {
      title: s.table.name, cols: [...s.table.cols, label],
      rows: rows.map((r, j) => ({ id: `w${r.i}`, cells: [...r.cells, j <= known ? values[j] : ''], group: part(r.cells), state: j === cur ? 'active' : inFrame.has(j) ? 'match' : 'idle' })),
    }
  }
  const over = `OVER (${s.partition ? `PARTITION BY ${s.partition} ` : ''}ORDER BY ${s.order})`
  const frames: Frame[] = [{ caption: `${label} ${over}: rows are lined up${s.partition ? ` per ${s.partition} (colour = partition)` : ''}, ordered by ${s.order}.`, say: s.partition ? "First, the rows are split into groups, and each group is put in order. Nothing gets squashed." : "First, the rows are simply put in order. Nothing gets squashed.", tables: [table(-1, -1)] }]
  rows.forEach((r, j) => {
    const n = frameOf(j).length
    frames.push({ caption: fn === 'lag' ? `Row ${fmt(r.cells[0])} looks one row back${n ? '' : ': nothing there, so NULL'}.` : `Row ${fmt(r.cells[0])}: the window is the ${n} highlighted row${n === 1 ? '' : 's'} → ${fmt(values[j])}.`, say: fn === 'lag' ? (n ? pick(['This row peeks at the one just before it.', 'Same again. One step back.', 'And one step back.'], j) : 'This is the first row in its group. It looks back, and there is nothing there. So, null.')
      : n === 1 ? 'For this row, the window is just itself.' : pick([`Now the window covers ${n2w(n)} rows, the highlighted ones.`, `Move down a row, and look at the window again. ${n2w(n)[0].toUpperCase() + n2w(n).slice(1)} rows this time.`], j), tables: [table(j, j)] })
  })
  frames.push({ caption: 'Every row kept its identity and gained a value computed from its window. No rows were collapsed.', say: 'And look, every original row is still here. It just learned something new about its neighbours.', tables: [table(-1, rows.length)] })
  return frames
}

function union(s: Extract<Spec, { type: 'union' }>): Frame[] {
  const all = [...s.top.rows.map((c, i) => ({ id: `t${i}`, cells: c })), ...s.bottom.rows.map((c, i) => ({ id: `b${i}`, cells: c }))]
  const seen = new Set<string>()
  const dup = all.map((r) => { const k = JSON.stringify(r.cells); const d = seen.has(k); seen.add(k); return d })
  const word = s.all ? 'UNION ALL' : 'UNION'
  const frames: Frame[] = [
    { caption: `${word}: two queries with the same columns…`, say: 'Two separate results, with the same shape.', tables: [tbl(s.top, 't'), tbl(s.bottom, 'b')] },
    { caption: '…stacked on top of each other: rows are added, not columns.', say: 'We are not matching anything up here. We just put one pile on top of the other.', tables: [{ title: 'result', cols: s.top.cols, rows: all.map((r, i) => ({ ...r, state: i >= s.top.rows.length ? 'new' : 'idle' })) }] },
  ]
  if (!s.all) frames.push({ caption: `UNION then removes duplicate rows (${dup.filter(Boolean).length} here). UNION ALL would keep them.`, say: 'And then a plain union does some extra work you may not have asked for. It hunts down exact duplicates and removes them.', tables: [{ title: 'result', cols: s.top.cols, rows: all.map((r, i) => ({ ...r, state: dup[i] ? 'dropped' : 'kept' })) }] })
  return frames
}

function timeline(s: Extract<Spec, { type: 'timeline' }>): Frame[] {
  const cols = ['time', ...s.lanes, ...(s.value ? [s.value] : [])]
  const row = (st: (typeof s.steps)[number], i: number, state: RowState): VRow => ({
    id: `s${i}`, state: st.bad ? 'dropped' : state,
    cells: [`t${i + 1}`, ...s.lanes.map((_, l) => (l === st.lane ? st.text : '')), ...(s.value ? [st.value ?? ''] : [])],
  })
  return [
    { caption: `Two sessions, ${s.lanes.join(' and ')}, running at the same time. Watch the order of events.`, say: 'Two people are using the database at the very same moment. Keep your eye on the order of events, because that is where the whole story is.', tables: [{ title: 'timeline', cols, rows: [] }] },
    ...s.steps.map((st, i) => ({
      caption: `${s.lanes[st.lane]}: ${st.text}${st.bad ? '  ✗' : ''}`,
      say: `${s.lanes[st.lane]}: ${st.text}.${st.bad ? ' And right there is the problem.' : ''}`.replace(/\.\.+/g, '.'),
      tables: [{ title: 'timeline', cols, rows: s.steps.slice(0, i + 1).map((x, j) => row(x, j, j === i ? 'new' : 'idle')) }],
    })),
  ]
}

function pipeline(s: Extract<Spec, { type: 'pipeline' }>): Frame[] {
  const t = (n: number): VTable => ({
    title: s.title ?? 'execution order', cols: ['step', ...(s.cols ?? ['clause', 'what happens'])],
    rows: s.steps.map(([clause, what], i) => ({ id: `p${i}`, cells: [i + 1, clause, i <= n ? what : ''], state: i === n ? 'active' : i < n ? 'kept' : 'dim' })),
  })
  return [
    { caption: s.intro ?? 'You write SELECT first, but Postgres runs the clauses in a different order.', tables: [t(-1)] },
    ...s.steps.map(([clause, what], i) => ({ caption: `${i + 1}. ${clause}: ${what}`, say: `${i === s.steps.length - 1 ? 'And finally' : pick(['First', 'Then', 'Next', 'After that'], i)}, ${clause}. ${what[0].toUpperCase() + what.slice(1)}.`.replace(/\.\.+$/, '.'), tables: [t(i)] })),
  ]
}

function steps(s: Extract<Spec, { type: 'steps' }>): Frame[] {
  // Rows are identified by their first cell (plus occurrence), so a row that moves between steps glides.
  return s.steps.map((st) => ({
    caption: st.caption, ...(st.say ? { say: st.say } : {}),
    tables: st.tables.map((t) => {
      const seen = new Map<string, number>()
      return {
        title: t.name, cols: t.cols,
        rows: t.rows.map((cells, i) => {
          const k = fmt(cells[0]); const n = seen.get(k) ?? 0; seen.set(k, n + 1)
          return { id: `${t.name}-${k}-${n}`, cells, state: t.drop?.includes(i) ? 'dropped' : t.highlight?.includes(i) ? 'match' : t.dim?.includes(i) ? 'dim' : 'idle' }
        }),
      }
    }),
  }))
}

export function compile(spec: Spec): Frame[] {
  switch (spec.type) {
    case 'join': return join(spec)
    case 'filter': return filter(spec)
    case 'groupby': return groupby(spec)
    case 'window': return windowFn(spec)
    case 'union': return union(spec)
    case 'timeline': return timeline(spec)
    case 'pipeline': return pipeline(spec)
    case 'steps': return steps(spec)
    default: throw new Error(`unknown diagram type "${(spec as { type: string }).type}"`)
  }
}
