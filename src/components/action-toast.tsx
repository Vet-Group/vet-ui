import { X } from 'lucide-react'
import { cn } from '../lib/cn'
import { Button } from './ui/button'

export interface Toast {
  /** Changes with every message, so the same words twice still show again. */
  id: number
  text: string
  /** The label of the button that moves on ("Đơn sau", "Về danh sách"): the person moves when they choose. */
  next?: string
  /** Several things to do from here, each a button of its own. */
  actions?: readonly { label: string; run: () => void }[]
}

/** 44px touch targets on a phone, as the buttons of the Workspace have (`button.tsx`). */
const TOUCH = 'mobile:h-11 mobile:px-4'

/**
 * A short confirmation at the bottom of the screen after an action (UX-06: what was done, in words). The live region is
 * always in the page so a screen reader announces each message; the screen that owns it removes it after a while.
 */
export function ActionToast({
  toast,
  onNext,
  onClose,
}: {
  toast: Toast | null
  onNext: () => void
  onClose: () => void
}) {
  return (
    <div
      role="status"
      aria-label="Kết quả thao tác"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-end px-4 mobile:bottom-[calc(var(--vet-tabbar-h)+env(safe-area-inset-bottom)+12px)] mobile:justify-center"
    >
      {toast ? (
        <div
          key={toast.id}
          className={cn('vet-dark vet-rise pointer-events-auto flex min-w-0 max-w-[min(520px,100%)] items-center gap-3 px-4 py-2.5 text-sm', (toast.next || toast.actions) && 'flex-wrap')}
        >
          <p className={cn('m-0 min-w-0 flex-1 break-words', toast.next || toast.actions ? 'basis-[240px]' : 'basis-auto')}>{toast.text}</p>
          <span className="flex shrink-0 items-center gap-2">
            {toast.next ? (
              <Button size="sm" variant="secondary" className={TOUCH} onClick={onNext}>
                {toast.next}
              </Button>
            ) : null}
            {toast.actions?.map(({ label, run }) => (
              <Button key={label} size="sm" variant="secondary" className={TOUCH} onClick={run}>
                {label}
              </Button>
            ))}
            <button
              type="button"
              title="Đóng"
              aria-label="Đóng thông báo"
              onClick={onClose}
              className="btn btn-quiet grid size-8 shrink-0 place-items-center p-0 mobile:size-11"
            >
              <X className="size-4" aria-hidden />
            </button>
          </span>
        </div>
      ) : null}
    </div>
  )
}
