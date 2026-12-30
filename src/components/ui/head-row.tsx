import type { ReactNode } from 'react'

/** A column of a table head: its words, or [words, classes] where its cell differs from `cell`. `null` and `false` leave it out. */
export type HeadCell = ReactNode | readonly [ReactNode, string?]

/** The head of a table with one row: `cell` are the classes every column has, `row` those of the row. */
export function HeadRow({ of, cell, row, className }: { of: readonly HeadCell[]; cell?: string; row?: string; className?: string }) {
  const columns = of.filter((column) => column !== null && column !== undefined && column !== false)
  return (
    <thead className={className}>
      <tr className={row}>
        {columns.map((column, index) => {
          const [words, own] = Array.isArray(column) ? (column as [ReactNode, string?]) : [column as ReactNode]
          return (
            <th key={index} scope="col" className={own ?? cell}>
              {words}
            </th>
          )
        })}
      </tr>
    </thead>
  )
}
