import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

/**
 * One message of a talk, a mail or the comments under a record (`.vet-message`): who and when over the words. Ours stands at the
 * end on a pale blue; `inside` is a note the other side does not see, on a pale amber, and says so in words.
 */
export function Message({
  by,
  at,
  avatar,
  own = false,
  inside = false,
  children,
  className,
}: {
  by: string
  at: ReactNode
  avatar?: ReactNode
  own?: boolean
  inside?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <article className={cn('flex max-w-[85%] items-end gap-2', own ? 'flex-row-reverse self-end' : 'self-start', className)}>
      {avatar}
      <div className="flex min-w-0 flex-col gap-1">
        <p className={cn('m-0 flex flex-wrap gap-x-2 text-xs text-secondary', own && 'justify-end')}>
          <span className="font-semibold text-heading">{by}</span>
          {inside ? <span>Ghi chú nội bộ</span> : null}
          <span>{at}</span>
        </p>
        <div data-own={own ? '' : undefined} data-inside={inside ? '' : undefined} className="vet-message px-3.5 py-2.5 text-sm [overflow-wrap:anywhere]">
          {children}
        </div>
      </div>
    </article>
  )
}
