import { useEffect, useRef } from 'react'

/**
 * The composer's editor→draft flush.
 *
 * The contentEditable DOM is the source of truth (submit and the compositionend /
 * keydown paths re-read it synchronously), so a flush only has to land before the
 * next read — which makes the high-frequency paths (typing, holding ⌘V into a
 * growing editor) safe to coalesce to one per frame instead of running O(n²)
 * across the burst. Immediate paths cancel any pending coalesced run first, so
 * they never read a stale draft.
 */
export function useComposerFlush(
  syncDraftFromEditor: (typing: boolean, editor: HTMLDivElement) => void,
  refreshTrigger: () => void
) {
  const flushRafRef = useRef<number | undefined>(undefined)

  const flushEditorToDraft = (editor: HTMLDivElement, typing = false) => {
    if (flushRafRef.current !== undefined) {
      window.cancelAnimationFrame(flushRafRef.current)
      flushRafRef.current = undefined
    }

    syncDraftFromEditor(typing, editor)

    window.setTimeout(refreshTrigger, 0)
  }

  const scheduleFlushEditorToDraft = (editor: HTMLDivElement) => {
    if (flushRafRef.current !== undefined) {
      return
    }

    flushRafRef.current = window.requestAnimationFrame(() => {
      flushRafRef.current = undefined
      flushEditorToDraft(editor, true)
    })
  }

  useEffect(
    () => () => {
      if (flushRafRef.current !== undefined) {
        window.cancelAnimationFrame(flushRafRef.current)
      }
    },
    []
  )

  return { flushEditorToDraft, scheduleFlushEditorToDraft }
}
