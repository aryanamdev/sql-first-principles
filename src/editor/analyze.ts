// Lightweight SQL reading for live hints (not a parser): finds top-level clauses and common beginner mistakes.

/** Replace string literals, quoted names and comments with spaces (same length), so positions stay valid. */
export function mask(sql: string): string {
  return sql.replace(/'(?:[^']|'')*'?|"[^"]*"?|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|\$(\w*)\$[\s\S]*?(?:\$\1\$|$)/g, (m) => m.replace(/[^\n]/g, ' '))
}

export const CLAUSES = ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET'] as const
export type Clause = (typeof CLAUSES)[number]
// The order Postgres logically runs them in.
export const RUN_ORDER: Clause[] = ['FROM', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT', 'ORDER BY', 'LIMIT', 'OFFSET']

export type Found = { clause: Clause; from: number; to: number }

/** Top-level clauses of each statement (ignores anything inside parentheses, i.e. subqueries). */
export function statements(sql: string): Found[][] {
  const m = mask(sql)
  const out: Found[][] = [[]]
  let depth = 0
  const re = /\(|\)|;|\b(select|from|where|group\s+by|having|order\s+by|limit|offset|union|intersect|except)\b/gi
  for (let x; (x = re.exec(m)); ) {
    if (x[0] === '(') depth++
    else if (x[0] === ')') depth = Math.max(0, depth - 1)
    else if (x[0] === ';') { out.push([]); depth = 0 }
    else if (depth === 0) {
      const word = x[1].toUpperCase().replace(/\s+/g, ' ')
      if (['UNION', 'INTERSECT', 'EXCEPT'].includes(word)) out.push([])
      else out[out.length - 1].push({ clause: word as Clause, from: x.index, to: x.index + x[0].length })
    }
  }
  return out.filter((s) => s.length)
}

export type Hint = { from: number; to: number; severity: 'error' | 'warning' | 'info'; message: string }

export function lint(sql: string): Hint[] {
  const m = mask(sql)
  const hints: Hint[] = []
  // Match against the real text, but skip matches that touch a string, quoted name or comment.
  const find = (re: RegExp, severity: Hint['severity'], message: string, group = 0) => {
    for (const x of sql.matchAll(re)) {
      if (m.slice(x.index!, x.index! + x[0].length) !== x[0]) continue
      const start = x.index! + (group ? x[0].indexOf(x[group]) : 0)
      hints.push({ from: start, to: start + x[group].length, severity, message })
    }
  }

  find(/(?:=|<>|!=)\s*null\b/gi, 'warning', 'Nothing is ever equal to NULL, so this is never true. Use IS NULL (or IS NOT NULL).')
  find(/\bnot\s+in\s*\(\s*select\b/gi, 'info', 'If this subquery can return a NULL, NOT IN returns no rows at all. NOT EXISTS is the safe version.')
  find(/,(\s*)from\b/gi, 'error', 'Remove the comma before FROM: the last column has no comma after it.')
  find(/\bselect\s+(distinct\s+)?,/gi, 'error', 'Nothing before this comma: a column is missing.')
  // "double quotes" right after a comparison usually meant 'text'.
  for (const x of sql.matchAll(/(=|<>|!=|like|ilike)\s*("[^"\n]*")/gi)) {
    const at = x.index! + x[0].indexOf(x[2])
    hints.push({ from: at, to: at + x[2].length, severity: 'warning', message: `Double quotes mean a column name. For text, use single quotes: '${x[2].slice(1, -1)}'.` })
  }

  for (const st of statements(sql)) {
    // Written order: each clause must come after the ones before it in SELECT … FROM … WHERE … order.
    let maxIdx = -1, maxClause: Clause | null = null
    for (const c of st) {
      const i = CLAUSES.indexOf(c.clause)
      if (i < maxIdx && maxClause) hints.push({ from: c.from, to: c.to, severity: 'error', message: `${c.clause} must come before ${maxClause}. The order is SELECT … FROM … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT.` })
      if (i > maxIdx) { maxIdx = i; maxClause = c.clause }
    }
    // Aggregates / window functions inside this statement's WHERE.
    const where = st.find((c) => c.clause === 'WHERE')
    if (where) {
      const next = st.find((c) => c.from > where.from)
      const body = m.slice(where.to, next ? next.from : undefined)
      let depth = 0
      for (let i = 0; i < body.length; i++) {
        if (body[i] === '(') depth++
        if (body[i] === ')') depth--
        if (depth > 0) continue
        const rest = body.slice(i)
        const agg = /^\b(count|sum|avg|min|max)\s*\(/i.exec(rest)
        if (agg && /\W/.test(body[i - 1] ?? ' ')) hints.push({ from: where.to + i, to: where.to + i + agg[1].length, severity: 'error', message: 'WHERE runs before rows are grouped, so it can\'t use aggregates. Put this condition in HAVING (after GROUP BY).' })
        const win = /^\b(row_number|rank|dense_rank|lag|lead)\s*\(/i.exec(rest)
        if (win && /\W/.test(body[i - 1] ?? ' ')) hints.push({ from: where.to + i, to: where.to + i + win[1].length, severity: 'error', message: 'Window functions run after WHERE. Compute it in a CTE, then filter in the outer query.' })
      }
    }
    const sel = st.find((c) => c.clause === 'SELECT')
    if (sel && st.some((c) => c.clause === 'GROUP BY') && /^\s*\*/.test(m.slice(sel.to))) {
      hints.push({ from: sel.from, to: sel.to, severity: 'warning', message: 'SELECT * with GROUP BY fails: every column must be grouped or aggregated.' })
    }
  }
  return hints
}
