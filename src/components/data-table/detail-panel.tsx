import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Dialog, DialogContent } from '../ui/dialog'
import { MID_QUERY, useMediaQuery } from '../../lib/media-query'

/**
 * Detail of the record open in a table (`?open=` in the URL). From 1181px it is a panel beside the table;
 * at 1180px and below a sheet over it, full screen on a phone (UX-08). Closing it, with the button or Escape,
 * clears the record from the URL.
 */
export function DetailPanel({
  open,
  title,
  badges,
  onClose,
  children,
}: {
  open: boolean
  title: string
  /** Shown beside the title, e.g. the store and the SLA of an order. */
  badges?: ReactNode
  onClose: () => void
  children: ReactNode
}) {
  const sheet = useMediaQuery(MID_QUERY)
  if (!open) return null
  if (sheet) {
    return (
      <Dialog open onOpenChange={(next) => (next ? undefined : onClose())}>
        <DialogContent title={title} placement="right" className="mobile:w-screen">
          {badges ? <div className="flex flex-wrap items-center gap-2 px-4 pt-3">{badges}</div> : null}
          <div className="flex-1 p-4">{children}</div>
        </DialogContent>
      </Dialog>
    )
  }
  return (
    <aside
      aria-label={title}
      className="motion-dim sticky top-4 flex max-h-[calc(100vh-32px)] w-[460px] shrink-0 flex-col self-start overflow-y-auto rounded-card border border-line bg-surface shadow-card"
    >
      <div className="flex items-start gap-3 border-b border-divider px-4 py-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <h2 className="m-0 font-mono text-md font-semibold">{title}</h2>
          {badges}
        </div>
        <button
          type="button"
          title="Đóng"
          aria-label="Đóng"
          onClick={onClose}
          className="grid size-8 shrink-0 place-items-center rounded-control text-icon hover:bg-divider"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <div className="p-4">{children}</div>
    </aside>
  )
}
