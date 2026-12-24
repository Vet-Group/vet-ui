import { useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { SERIES_FILL, share } from './series'

/** The width of one character of the 12px figures of the chart. */
const CHAR = 7.25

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
 * label under it. Too many to fit stand closer, and only the largest and the last write their value and every few their
 * label: the chart never scrolls sideways. The chart is an image whose
 * `label` names it; every column says its label and value in its title, and the same numbers are in a table for a
 * screen reader.
 *
 * `dense`: narrow columns, so a month of days fits a wide screen, each writing its `axis` under it.
 *
 * `mark`: a dashed line the columns are read against (V5.1 GD-08), named under the chart.
 */
export function ColumnChart({ label, columns, valueHeader, dense = false, mark }: { label: string; columns: Column[]; valueHeader: string; dense?: boolean; mark?: { value: number; label: string } }) {
  const max = Math.max(0, mark?.value ?? 0, ...columns.map((column) => column.value))
  const box = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(0)
  useLayoutEffect(() => {
    const element = box.current
    if (!element) return
    const measure = () => setRoom(element.clientWidth)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(measure)
    watch.observe(element)
    return () => watch.disconnect()
  }, [])
  const names = columns.map((column) => (dense ? (column.axis ?? column.label) : column.label))
  const longest = (words: string[]) => Math.max(0, ...words.map((word) => word.length)) * CHAR
  const own = Math.max(dense ? 18 : 34, longest(columns.map((column) => column.text)), dense ? longest(names) : 0, longest(columns.map((column) => column.sub ?? '')))
  const tight = room > 0 && columns.length > 1 && columns.length * (own + (dense ? 4 : 8)) > room
  const every = tight ? Math.max(1, Math.ceil(((longest(names) + 8) * columns.length) / room)) : 1
  const last = columns.length - 1
  const top = columns.findIndex((column) => column.value === Math.max(...columns.map((one) => one.value)))
  const topIsClear = tight && ((last - top) / columns.length) * room > own + 8
  const says = (index: number) => !tight || index === last || (index === top && topIsClear)
  const width = tight ? 'min-w-0' : dense ? 'min-w-[1.125rem]' : 'min-w-[2.125rem]'
  const gap = tight ? (columns.length > 40 ? 'gap-px' : 'gap-0.5') : dense ? 'gap-1' : 'gap-2'
  // A word wider than its narrow column is centred over it, and kept inside the chart at both ends.
  const word = (index: number) => (tight ? cn('flex w-0 whitespace-nowrap', (index + 0.5) * (room / columns.length) < own / 2 ? 'justify-start self-start' : (last - index + 0.5) * (room / columns.length) < own / 2 ? 'justify-end self-end' : 'justify-center') : undefined)
  return (
    <figure className="m-0 min-w-0">
      <div ref={box}>
        <div role="img" aria-label={label} className="flex min-w-0 flex-col">
          <div className={cn('relative flex h-43 items-end border-b border-line pt-4', gap)}>
            {mark ? (
              <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 top-4">
                <span data-mark className="absolute inset-x-0 border-t-2 border-dashed border-gold" style={{ bottom: `calc(${share(mark.value, max)} * 0.8)` }} />
              </span>
            ) : null}
            {columns.map((column, index) => (
              <div
                key={column.key}
                title={`${column.label}${column.sub ? ` (${column.sub})` : ''}: ${column.text}`}
                className={cn('flex h-full flex-1 flex-col items-center justify-end gap-1', width)}
              >
                {says(index) ? <span className={cn('whitespace-nowrap font-mono text-xs text-fg', word(index))}>{column.text}</span> : null}
                <span className={cn('block w-full max-w-7 rounded-t-sm', SERIES_FILL[1])} style={{ height: `calc(${share(column.value, max)} * 0.8)` }} />
              </div>
            ))}
          </div>
          <div className={cn('flex pt-1', gap)}>
            {columns.map((column, index) => (
              <span key={column.key} className={cn('flex-1 text-center font-mono text-xs text-secondary', width, dense && 'whitespace-nowrap', tight && 'flex flex-col items-center')}>
                {!tight ? names[index] : (last - index) % every ? null : <span className={word(index)}>{names[index]}</span>}
                {column.sub && !tight ? <span className="block whitespace-nowrap font-normal text-fg">{column.sub}</span> : null}
              </span>
            ))}
          </div>
        </div>
      </div>
      {mark ? (
        <p className="m-0 mt-2 flex items-center gap-1.5 text-xs text-secondary">
          <i aria-hidden className="inline-block w-4 border-t-2 border-dashed border-gold" />
          {mark.label}
        </p>
      ) : null}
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
