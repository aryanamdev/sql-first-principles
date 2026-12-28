import { useEffect, useRef } from 'react'
import { EditorView, basicSetup } from 'codemirror'
import { keymap } from '@codemirror/view'
import { Prec } from '@codemirror/state'
import { indentUnit } from '@codemirror/language'
import { python } from '@codemirror/lang-python'
import { oneDark } from '@codemirror/theme-one-dark'

/** A small Python editor. `docKey` changing loads `value` as a fresh document. */
export function PyEditor({ docKey, value, onChange, onRun, dark }: { docKey: string; value: string; onChange: (v: string) => void; onRun: () => void; dark: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const cb = useRef({ onChange, onRun, value })
  cb.current = { onChange, onRun, value }
  useEffect(() => {
    const view = new EditorView({
      parent: host.current!, doc: cb.current.value,
      extensions: [
        Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => (cb.current.onRun(), true) }])),
        basicSetup, python(), indentUnit.of('    '), EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': 'Python code' }),
        EditorView.updateListener.of((u) => { if (u.docChanged) cb.current.onChange(u.state.doc.toString()) }),
        ...(dark ? [oneDark] : []),
      ],
    })
    return () => view.destroy()
  }, [docKey, dark])
  return <div className="editor" ref={host} />
}
