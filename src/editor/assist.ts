// CodeMirror extensions: hover docs, function/snippet completions, signature hints, live mistake warnings.
import { hoverTooltip, showTooltip, EditorView, placeholder, type Tooltip } from '@codemirror/view'
import { StateField, type EditorState } from '@codemirror/state'
import { snippetCompletion, type CompletionContext, type Completion } from '@codemirror/autocomplete'
import { linter, lintGutter } from '@codemirror/lint'
import { DOCS, lookup, SNIPPETS, type Doc } from './docs'
import { lint, mask } from './analyze'

export type Types = Record<string, Record<string, string>> // table → column → type

const el = (tag: string, cls: string, text: string) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e }
function docDom(name: string, doc: Doc) {
  const box = el('div', 'cm-doc', '')
  box.append(el('code', 'cm-doc-sig', doc.sig), el('p', '', doc.desc))
  if (doc.example) box.append(el('code', 'cm-doc-ex', doc.example))
  box.dataset.name = name
  return box
}

const COMPOUND = /^(group|order|partition)\s+by$|^(left|right|full|cross)\s+join$|^union\s+all$/i

/** Hover a keyword, function, table or column to see what it is. */
const hover = (types: () => Types) => hoverTooltip((view, pos) => {
  const line = view.state.doc.lineAt(pos)
  const text = line.text
  let s = pos - line.from, e = s
  while (s > 0 && /\w/.test(text[s - 1])) s--
  while (e < text.length && /\w/.test(text[e])) e++
  if (s === e) return null
  const word = text.slice(s, e)
  // Two-word keywords: try with the previous / next word.
  const prev = /(\w+)\s+$/.exec(text.slice(0, s))?.[1]
  const next = /^\s+(\w+)/.exec(text.slice(e))?.[1]
  const pair = [prev && `${prev} ${word}`, next && `${word} ${next}`].find((p) => p && COMPOUND.test(p))
  const doc = (pair && lookup(pair.replace(/\s+/g, ' '))) || lookup(word)
  let dom: HTMLElement | null = null
  if (doc) dom = docDom(doc.name, doc)
  else {
    const t = types()
    if (t[word]) dom = el('div', 'cm-doc', `table ${word}: ${Object.keys(t[word]).join(', ')}`)
    else {
      const owners = Object.entries(t).filter(([, cols]) => cols[word]).map(([tb, cols]) => `${tb}.${word} · ${cols[word]}`)
      if (owners.length) dom = el('div', 'cm-doc', owners.join('\n'))
    }
  }
  if (!dom) return null
  return { pos: line.from + s, end: line.from + e, above: true, create: () => ({ dom: dom! }) }
}, { hoverTime: 350 })

/** Functions (with their signature) and pattern snippets in autocomplete. */
function completions(ctx: CompletionContext) {
  const word = ctx.matchBefore(/[\w-]+/)
  if (!word || (word.from === word.to && !ctx.explicit)) return null
  const options: Completion[] = [
    ...Object.entries(DOCS).filter(([, d]) => d.fn).map(([name, d]) => ({
      label: name, type: 'function', detail: d.sig.replace(/^\w+/, ''), info: d.desc, apply: `${name}(`, boost: -1,
    })),
    ...SNIPPETS.map((sn) => snippetCompletion(sn.template, { label: sn.label, detail: sn.detail, type: 'text', info: 'Snippet: Tab jumps between the blanks.' })),
  ]
  return { from: word.from, options, validFor: /^[\w-]*$/ }
}

/** While typing inside fn( … ), show fn's signature above the cursor. */
function signatureAt(state: EditorState): Tooltip | null {
  const pos = state.selection.main.head
  const start = Math.max(0, pos - 400)
  const before = mask(state.doc.sliceString(start, pos))
  let depth = 0
  for (let i = before.length - 1; i >= 0; i--) {
    if (before[i] === ')') depth++
    else if (before[i] === '(') {
      if (depth-- > 0) continue
      const name = /(\w+)\s*$/.exec(before.slice(0, i))?.[1]
      const doc = name && lookup(name)
      if (!doc || !doc.fn) return null
      return { pos: start + i, above: false, arrow: true, create: () => ({ dom: el('div', 'cm-sig', doc.sig) }) }
    }
  }
  return null
}
const signature = StateField.define<Tooltip | null>({
  create: signatureAt,
  update: (v, tr) => (tr.docChanged || tr.selection ? signatureAt(tr.state) : v),
  provide: (f) => showTooltip.from(f),
})

const mistakes = linter((view) => lint(view.state.doc.toString()).map((h) => ({ ...h, source: 'hint' })), { delay: 500 })

export const assist = (types: () => Types) => [
  hover(types),
  signature,
  mistakes,
  lintGutter(),
  placeholder('Write SQL here. Ctrl+Space for suggestions, hover any keyword for help.'),
  EditorView.baseTheme({
    '.cm-doc': { padding: '6px 10px', maxWidth: '380px', whiteSpace: 'pre-line', fontFamily: 'system-ui, sans-serif', fontSize: '13px' },
    '.cm-doc p': { margin: '4px 0' },
    '.cm-doc-sig, .cm-doc-ex, .cm-sig': { fontFamily: 'var(--mono)', fontSize: '12px' },
    '.cm-doc-ex': { opacity: 0.75 },
    '.cm-sig': { padding: '3px 8px' },
  }),
]
export const sqlCompletions = completions
