import { useEffect } from 'react'

/**
 * Escape with the list of a select open (`appearance: base-select`) closes the list alone. The page gets that key, unlike
 * with the browser's own list, so a Radix layer around the select would close too and the form would be lost: the key is
 * stopped here, before Radix hears it, and the browser still closes the list.
 */
export function useEscapeForOpenList() {
  useEffect(() => {
    const keep = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !(event.target instanceof Element)) return
      try {
        if (event.target.closest('select')?.matches(':open')) event.stopPropagation()
      } catch {
        // A browser without `:open` has its own list, which keeps the key to itself.
      }
    }
    window.addEventListener('keydown', keep, true)
    return () => window.removeEventListener('keydown', keep, true)
  }, [])
}
