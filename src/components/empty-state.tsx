import { Inbox, type LucideIcon } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { Button } from './ui/button'
import { formatClock } from '../lib/format'
import { cn } from '../lib/cn'

/** Nothing here yet (V5.1 TN-08, trong_lan_dau): what is missing, who does what about it, and one button to begin. */
export function EmptyState({ title, icon: Icon = Inbox, children, action, className }: { title: string; icon?: LucideIcon; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center gap-2 px-4 py-10 text-center', className)}>
      <Icon className="mb-1 size-8 text-icon" aria-hidden />
      <p className="m-0 text-md font-semibold text-heading">{title}</p>
      {children ? <div className="max-w-prose text-sm">{children}</div> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}

/** Nothing in one part of a card or a dialog: one quiet sentence, where the whole `EmptyState` would be too much. */
export function EmptyLine({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('m-0 text-label text-secondary', className)} {...props} />
}

/** No row matches the filters (trong_do_loc): one sentence and the button that takes the filters off. */
export function NoMatch({ onClear, className, children = 'Không có dòng nào khớp.' }: { onClear?: () => void; className?: string; children?: ReactNode }) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-4 py-10 text-center text-sm', className)}>
      <p className="m-0">{children}</p>
      {onClear ? <Button onClick={onClear}>Xoá lọc</Button> : null}
    </div>
  )
}

/** The last line of a screen (TN-02.2): where its numbers come from and when they were read. */
export function SourceLine({ source, at, children }: { source: string; at?: Date | null; children?: ReactNode }) {
  return (
    <p className="m-0 mt-6 text-xs leading-4.5 text-secondary">
      Nguồn: {source}
      {at ? ` · Cập nhật ${formatClock(at)}` : ''}
      {children ? <> · {children}</> : null}
    </p>
  )
}
