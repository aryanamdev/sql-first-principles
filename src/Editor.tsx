import { useEffect, useRef } from 'react'
import { EditorView, basicSetup } from 'codemirror'
import { keymap } from '@codemirror/view'
import { Prec } from '@codemirror/state'
import { sql, PostgreSQL } from '@codemirror/lang-sql'
import { oneDark } from '@codemirror/theme-one-dark'
import { assist, sqlCompletions, type Types } from './editor/assist'

type Props = {
  docKey: string // changing it loads `value` as a fresh document
  value: string
  onChange: (v: string) => void
  onRun: () => void
  dark: boolean
  schema: Record<string, string[]>
  types: Types // for hover info on tables and columns
}

export function Editor({ docKey, value, onChange, onRun, dark, schema, types }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const cb = useRef({ onChange, onRun, types })
  cb.current = { onChange, onRun, types }
  // The editor is rebuilt when the theme or schema changes; keep the current text unless the document itself changed.
  const last = useRef({ docKey, doc: value })

  useEffect(() => {
    const lang = sql({ dialect: PostgreSQL, schema, upperCaseKeywords: true })
    const doc = last.current.docKey === docKey ? last.current.doc : value
    last.current = { docKey, doc }
    const view = new EditorView({
      parent: host.current!,
      doc,
      extensions: [
        Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => (cb.current.onRun(), true) }])),
        basicSetup,
        lang,
        lang.language.data.of({ autocomplete: sqlCompletions }),
        assist(() => cb.current.types),
        EditorView.lineWrapping,
        EditorView.updateListener.of((u) => {
          if (!u.docChanged) return
          last.current.doc = u.state.doc.toString()
          cb.current.onChange(last.current.doc)
        }),
        ...(dark ? [oneDark] : []),
      ],
    })
    view.focus()
    return () => view.destroy()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- value is only the initial doc for this docKey
  }, [docKey, dark, schema])

  return <div className="editor" ref={host} />
}
