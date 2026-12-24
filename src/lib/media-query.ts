import { useSyncExternalStore } from 'react'

/** Breakpoints: a phone or an upright tablet is 820px and below, mid at 1180px. */
export const MOBILE_QUERY = '(max-width: 820px)'
export const MID_QUERY = '(max-width: 1180px)'
/** Below 1024px a row of the order page keeps two buttons in sight and folds the rest into "⋯". */
export const COMPACT_QUERY = '(max-width: 1023px)'
/** A window too low for a tall bar that stays, whatever its width: a phone on its side. */
export const SHORT_QUERY = '(max-height: 560px)'

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}
