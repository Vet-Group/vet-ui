import type { ComponentProps, ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** A pane of the page (`.vet-card`): solid, set apart by its light and its soft shadow, with its title and its actions in one row. */
export function Card({
  title,
  actions,
  flush = false,
  className,
  children,
  ...props
}: Omit<ComponentProps<'section'>, 'title'> & {
  title?: ReactNode
  /** At the end of the row of the title. */
  actions?: ReactNode
  /** What it holds runs to its edges, as a table does. */
  flush?: boolean
}) {
  return (
    <section className={cn('vet-card min-w-0', flush && 'overflow-hidden', className)} {...props}>
      {title || actions ? (
        <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 px-5 pt-3 pb-1 mobile:px-4">
          <h2 className="m-0 min-w-0 flex-1 text-md font-semibold text-heading">{title}</h2>
          {actions}
        </div>
      ) : null}
      <div className={cn(!flush && 'px-5 pt-2 pb-5 mobile:px-4 mobile:pb-4')}>{children}</div>
    </section>
  )
}
