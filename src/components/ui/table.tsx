import type { ComponentProps } from 'react'
import { cn } from '../../lib/cn'

/**
 * The frame of a table whose cells a screen lays out itself: merged cells, a matrix, a head that stays, rows of two kinds. A list of
 * records is a `DataTable`, a few columns inside a card a `CompactTable`.
 */
export function Table({ className, ...props }: ComponentProps<'table'>) {
  return <table className={cn('w-full border-collapse', className)} {...props} />
}
