import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'
import { SERIES_FILL, share } from './series'
import { isGlass, lookRules } from '../../lib/colours'

export interface RankedRow {
  key: string
  label: string
  value: number
}

/**
 * A ranked list with one bar per row, one series, one axis: the place, what `lead` draws (a picture), the label (or
 * what `renderLabel` makes of it, a link), a bar as long as the value against the largest, and the value. Always
 * `rows` places tall: places without a row are left blank, so two lists side by side keep the same height. Each row
 * says its label and value in its title and to a screen reader.
 */
export function RankedBars({
  label,
  rows,
  places,
  unit,
  format = formatNumber,
  lead,
  renderLabel,
}: {
  /** The name of the list for a screen reader. */
  label: string
  rows: RankedRow[]
  places: number
  /** The unit after each value in the title, "cái". */
  unit: string
  /** How a value is written, in its title and beside its bar; a plain number by default ("37%" for a share). */
  format?: (value: number) => string
  lead?: (row: RankedRow) => ReactNode
  renderLabel?: (row: RankedRow) => ReactNode
}) {
  const max = Math.max(0, ...rows.map((row) => row.value))
  const shown = rows.slice(0, places)
  const blanks = Math.max(0, places - shown.length)
  return (
    <ol aria-label={label} className="m-0 flex list-none flex-col p-0">
      {shown.map((row, index) => (
        <li
          key={row.key}
          title={`${row.label}: ${format(row.value)} ${unit}`}
          data-hue={isGlass() ? lookRules().markOf?.(row.label)?.series : undefined}
          className="relative grid h-12 grid-cols-[1.25rem_auto_minmax(0,1fr)_auto] items-center gap-2.5 border-b border-divider last:border-b-0"
        >
          <span className="text-right font-mono text-xs text-secondary">{index + 1}</span>
          {lead ? lead(row) : <span aria-hidden />}
          <span className="flex min-w-0 flex-col gap-1">
            {/* On a phone the whole row (48px) opens the link of its label. */}
            <span className="truncate font-mono text-sm font-medium mobile:[&>a]:after:absolute mobile:[&>a]:after:inset-0 mobile:[&>a]:after:content-['']">{renderLabel ? renderLabel(row) : row.label}</span>
            <span aria-hidden data-bar="" className={cn('block h-1.5 rounded-r-sm', SERIES_FILL[1])} style={{ width: share(row.value, max, 3) }} />
          </span>
          <span className="font-mono text-sm font-semibold">
            {format(row.value)}
            <span className="sr-only"> {unit}</span>
          </span>
        </li>
      ))}
      {Array.from({ length: blanks }, (_, index) => (
        <li key={`blank-${index}`} aria-hidden className="h-12 border-b border-divider last:border-b-0" />
      ))}
    </ol>
  )
}
