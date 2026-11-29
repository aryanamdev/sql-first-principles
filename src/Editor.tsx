import { useEffect, useRef } from 'react'
import { EditorView, basicSetup } from 'codemirror'
import { keymap } from '@codemirror/view'
import { Prec } from '@codemirror/state'
import { sql, PostgreSQL } from '@codemirror/lang-sql'
import { oneDark } from '@codemirror/theme-one-dark'

type Props = {
  docKey: string // changing it loads `value` as a fresh document
  value: string
  onChange: (v: string) => void
  onRun: () => void
  dark: boolean
  schema: Record<string, string[]>
}

export function Editor({ docKey, value, onChange, onRun, dark, schema }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const cb = useRef({ onChange, onRun })
  cb.current = { onChange, onRun }

  useEffect(() => {
    const view = new EditorView({
      parent: host.current!,
      doc: value,
      extensions: [
        Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => (cb.current.onRun(), true) }])),
        basicSetup,
        sql({ dialect: PostgreSQL, schema, upperCaseKeywords: true }),
        EditorView.lineWrapping,
        EditorView.updateListener.of((u) => u.docChanged && cb.current.onChange(u.state.doc.toString())),
        ...(dark ? [oneDark] : []),
      ],
    })
    view.focus()
    return () => view.destroy()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- value is only the initial doc for this docKey
  }, [docKey, dark, schema])

  return <div className="editor" ref={host} />
}
