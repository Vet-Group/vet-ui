import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

export interface CompactColumn<T> {
  key: string
  head: ReactNode
  cell: (row: T) => ReactNode
  /** Numbers stand at the end of the cell, their digits under each other. */
  numeric?: boolean
  /** Its width, and where it hides, for the head and every cell, e.g. "w-20 mobile:hidden". */
  className?: string
  /** Of its cells alone, e.g. "font-semibold"; from the row when some rows differ. */
  cellClassName?: string | ((row: T) => string | undefined)
  /** Its cell in the total row. */
  total?: ReactNode
}

/**
 * A small table inside a card: few columns, all its rows, no paging, no sorting (`DataTable` has those). The first and the last
 * column stand flush with the card. With a `total` in any column a last row carries the totals, under a stronger line.
 */
export function CompactTable<T>({
  label,
  columns,
  rows,
  rowKey,
  empty,
  className,
}: {
  /** Name of the table for a screen reader. */
  label: string
  columns: readonly CompactColumn<T>[]
  rows: readonly T[]
  rowKey: (row: T) => string
  /** In place of a table without rows. */
  empty?: ReactNode
  className?: string
}) {
  if (rows.length === 0 && empty !== undefined) return empty
  const totals = columns.some((column) => column.total !== undefined)
  const box = (column: CompactColumn<T>, index: number) =>
    cn('px-2.5', index === 0 && 'pl-0', index === columns.length - 1 && 'pr-0', column.numeric && 'text-right tabular-nums', column.className)
  return (
    <table aria-label={label} className={cn('w-full table-fixed border-collapse text-label', className)}>
      <thead>
        <tr className="text-left">
          {columns.map((column, index) => (
            <th key={column.key} scope="col" className={cn('border-b border-line pb-2 pt-1.5 text-xs font-semibold text-secondary', box(column, index))}>
              {column.head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className={totals ? '[&>tr:last-child>td]:border-b-0' : undefined}>
        {rows.map((row) => (
          <tr key={rowKey(row)}>
            {columns.map((column, index) => (
              <td
                key={column.key}
                className={cn('border-b border-divider py-2.25', box(column, index), typeof column.cellClassName === 'function' ? column.cellClassName(row) : column.cellClassName)}
              >
                {column.cell(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
      {totals ? (
        <tfoot>
          <tr className="font-semibold">
            {columns.map((column, index) => (
              <td key={column.key} className={cn('border-t border-line py-2.25', box(column, index))}>
                {column.total}
              </td>
            ))}
          </tr>
        </tfoot>
      ) : null}
    </table>
  )
}
