import type { ComponentProps, HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** A block of a page (`.vet-card`): solid, set apart by its light and its soft shadow. Its head is `CardHeader`, its body `CardContent`. */
export function Card({ className, ...props }: ComponentProps<'section'>) {
  return <section className={cn('vet-card min-w-0 overflow-hidden', className)} {...props} />
}

/** The title of a card, what stands beside it, and its actions at the end of the row. */
export function CardHeader({
  title,
  aside,
  className,
  children,
}: {
  title: string
  aside?: ReactNode
  className?: string
  children?: ReactNode
}) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2.5 border-b border-divider px-4 py-3', className)}>
      <h2 className="m-0">{title}</h2>
      {children}
      {aside ? <div className="ml-auto">{aside}</div> : null}
    </div>
  )
}

/** The body of a card: the padding every block of a page shares. */
export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-3 p-4', className)} {...props} />
}
