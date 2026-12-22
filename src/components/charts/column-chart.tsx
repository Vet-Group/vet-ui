import { useLayoutEffect, useRef } from 'react'
import { cn } from '../../lib/cn'
import { SERIES_FILL, share } from './series'

export interface Column {
  key: string
  /** Under the column: a day, a group. */
  label: string
  value: number
  /** The value as written above the column and in its title. */
  text: string
  /** A second line under the label. */
  sub?: string
  /** What a `dense` chart writes under the column, shorter than `label` ("27" of "27/10"); the label by default. */
  axis?: string
}

/**
 * Columns of one series on one axis, as tall as their value against the largest, each with its value above and its
 * label under it. Too many to fit scroll sideways inside the chart, never the page. The chart is an image whose
 * `label` names it; every column says its label and value in its title, and the same numbers are in a table for a
 * screen reader.
 *
 * `dense`: narrow columns, so a month of days fits a wide screen, each writing its `axis` under it; when they still do
 * not fit, the chart opens scrolled to its end, the last column (the newest day) in view.
 */
export function ColumnChart({ label, columns, valueHeader, dense = false }: { label: string; columns: Column[]; valueHeader: string; dense?: boolean }) {
  const max = Math.max(0, ...columns.map((column) => column.value))
  const scroller = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = scroller.current
    if (dense && element) element.scrollLeft = element.scrollWidth
  }, [dense, columns.length])
  const width = dense ? 'min-w-[1.125rem]' : 'min-w-[2.125rem]'
  const gap = dense ? 'gap-1' : 'gap-2'
  return (
    <figure className="m-0 min-w-0">
      <div ref={scroller} className="overflow-x-auto">
        <div role="img" aria-label={label} className="flex w-max min-w-full flex-col">
          <div className={cn('flex h-[170px] items-end border-b border-line pt-[18px]', gap)}>
            {columns.map((column) => (
              <div
                key={column.key}
                title={`${column.label}${column.sub ? ` (${column.sub})` : ''}: ${column.text}`}
                className={cn('flex h-full flex-1 flex-col items-center justify-end gap-[3px]', width)}
              >
                <span className={cn('whitespace-nowrap font-mono text-fg-2', dense ? 'text-[12px]' : 'text-[12px]')}>{column.text}</span>
                <span className={cn('block w-full max-w-7 rounded-t-[4px]', SERIES_FILL[1])} style={{ height: `calc(${share(column.value, max)} * 0.8)` }} />
              </div>
            ))}
          </div>
          <div className={cn('flex pt-1', gap)}>
            {columns.map((column) => (
              <span key={column.key} className={cn('flex-1 text-center font-mono text-muted', width, dense ? 'whitespace-nowrap text-[12px]' : 'text-[12px]')}>
                {dense ? (column.axis ?? column.label) : column.label}
                {column.sub ? <span className="block whitespace-nowrap font-normal text-fg-2">{column.sub}</span> : null}
              </span>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="sr-only">
        <table aria-label={label}>
          <tbody>
            {columns.map((column) => (
              <tr key={column.key}>
                <th scope="row">{column.sub ? `${column.label} (${column.sub})` : column.label}</th>
                <td>
                  {valueHeader}: {column.text}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  )
}
