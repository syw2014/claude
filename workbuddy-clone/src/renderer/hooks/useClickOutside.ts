import { useEffect } from 'react'
import type { RefObject } from 'react'

// Real app's popovers (workspace/permission/model pickers) close on any outside click, not just
// a second click on the trigger — ours only toggled `open` from the trigger button itself, so a
// click anywhere else on the page left the dropdown stuck open. `mousedown` (not `click`) matches
// the real app's own feel: the popover closes as soon as the press starts outside it.
export function useClickOutside(ref: RefObject<HTMLElement>, onOutside: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return
    function handlePointerDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onOutside()
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [active, onOutside, ref])
}
