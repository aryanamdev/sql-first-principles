import { useEffect, type RefObject } from 'react'

/** Close a popover/drawer on outside click or Escape. `ignore` refs (e.g. the toggle button) don't count as outside. */
export function useDismiss(open: boolean, onClose: () => void, ref: RefObject<HTMLElement | null>, ...ignore: RefObject<HTMLElement | null>[]) {
  useEffect(() => {
    if (!open) return
    const inside = (t: EventTarget | null) => [ref, ...ignore].some((r) => r.current?.contains(t as Node))
    const onDown = (e: PointerEvent) => { if (!inside(e.target)) onClose() }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDown, true); document.removeEventListener('keydown', onKey) }
  }, [open, onClose, ref, ignore])
}
