import type { ReactNode } from 'react'

/** Where a nav entry or a palette row leads: a route of this SPA, or a page of Frappe Desk (full page load). */
export type Target = { to: string } | { href: string }

/** What the palette hands the results of a space: the text typed, its classes, its empty state and where to go. */
export interface PaletteResultsProps {
  text: string
  item: string
  heading: string
  /** The palette's "no result", shown only once the space's search has answered. */
  empty: ReactNode
  onGo: (target: Target) => void
}

/**
 * A Ctrl+K row of a space's read method (ADR-14), drawn by the shell: rows of one `group` share a heading; `tone` names a
 * Badge tone (a design token: `success`, `warn`, ...; any other shows as `neutral`); `detail` is a second, muted line.
 */
export interface PaletteRow {
  id: string
  label: string
  group: string
  target: Target
  badge?: { text: string; tone: string }
  detail?: string
}
