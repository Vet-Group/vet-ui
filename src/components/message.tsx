import type { ComponentProps, ReactNode } from 'react'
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

/** Where a message or a comment is written (`.vet-writer`): the words, then what can be added at the start and the button that sends at the end. */
export function Writer({ label, tools, send, className, ...props }: ComponentProps<'textarea'> & { label: string; tools?: ReactNode; send: ReactNode }) {
  return (
    <div className={cn('vet-writer flex flex-col gap-1 p-2', className)}>
      <textarea
        aria-label={label}
        rows={2}
        className="min-h-12 w-full resize-none rounded-control bg-transparent px-2.5 py-1.5 text-sm text-heading placeholder:text-secondary placeholder:opacity-100 mobile:text-input-touch"
        {...props}
      />
      <div className="flex flex-wrap items-center gap-1">
        {tools}
        <span className="ml-auto flex items-center gap-2">{send}</span>
      </div>
    </div>
  )
}
