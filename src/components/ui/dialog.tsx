import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useLayoutEffect, useState, type ComponentProps, type ReactNode } from 'react'
import { useClosingLayer } from '../../lib/closing-layer'
import { cn } from '../../lib/cn'
import { useEscapeForOpenList } from '../../lib/open-list'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close

const overlay = 'motion-dim fixed inset-0 z-40 bg-overlay'

interface ContentProps extends ComponentProps<typeof DialogPrimitive.Content> {
  title: string
  description?: string
  /** `center` is a modal, `right` the detail sheet used at 1180px and below, `bottom` the mobile "Thêm" sheet. */
  placement?: 'center' | 'right' | 'bottom'
  /**
   * The width of a `center` modal: `normal` (560px) for a short form, `wide` (880px) for the work of an order (its items,
   * files and address). At 820px and below both slide up from the foot of the screen, as wide as it (V5.1 F3).
   */
  size?: 'normal' | 'wide'
  children: ReactNode
}

const sizes = {
  normal: 'max-h-[85dvh] w-[min(560px,calc(100vw-32px))]',
  wide: 'max-h-[90dvh] w-[min(880px,calc(100vw-32px))]',
} as const

const placements = {
  center:
    'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-dialog shadow-modal mobile:inset-x-0 mobile:top-auto mobile:bottom-0 mobile:max-h-[92dvh] mobile:w-full mobile:translate-x-0 mobile:translate-y-0 mobile:rounded-b-none mobile:pb-[env(safe-area-inset-bottom)]',
  right: 'right-0 top-0 h-full w-[min(440px,100vw)] shadow-sheet',
  bottom:
    'inset-x-0 bottom-0 max-h-[82dvh] rounded-t-lg px-3 pb-[calc(16px+env(safe-area-inset-bottom))] pt-2 shadow-sheet-bottom',
} as const

/**
 * Hands over what has the focus as the dialog opens. It reads that while it renders, as the first child: an `autoFocus`
 * field has taken the focus before any effect runs, and Radix then calls no `onOpenAutoFocus`.
 */
function Opener({ onRead }: { onRead: (element: Element | null) => void }) {
  const [element] = useState(() => document.activeElement)
  useLayoutEffect(() => onRead(element), [element, onRead])
  return null
}

/**
 * Dialog and sheets share one Radix dialog, so focus trap, Escape and aria wiring come for free. A dialog is one layer:
 * a confirmation it needs shows inside it (`DialogBody`), never as a second dialog on top. The head carries the title,
 * an optional line under it and the close button. Closed, it gives the focus back to what had it: Radix does so only for
 * a `DialogTrigger`, and most screens open a dialog from their own state.
 */
export function DialogContent({ title, description, placement = 'center', size = 'normal', className, children, onCloseAutoFocus, ...props }: ContentProps) {
  const [opener, setOpener] = useState<Element | null>(null)
  const { layerRef } = useClosingLayer()
  useEscapeForOpenList()
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={overlay} />
      <DialogPrimitive.Content
        ref={layerRef}
        {...(description ? {} : { 'aria-describedby': undefined })}
        className={cn(
          'fixed z-50 flex min-w-0 flex-col overflow-y-auto border border-line bg-surface [--vet-sticky-top:calc(var(--vet-space-1)*15)]',
          placement === 'right' ? 'motion-sheet' : 'motion-float',
          placements[placement],
          placement === 'center' && sizes[size],
          className,
        )}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event)
          if (event.defaultPrevented || !(opener instanceof HTMLElement) || opener === document.body || !opener.isConnected) return
          event.preventDefault()
          // A screen that put the focus somewhere itself as the dialog closed keeps it there.
          if (document.activeElement === document.body) opener.focus({ preventScroll: true })
        }}
        {...props}
      >
        <Opener onRead={setOpener} />
        {placement === 'bottom' ? <div className="mx-auto mb-2.5 mt-1 h-1 w-9 rounded-pill bg-line" aria-hidden /> : null}
        <div className="sticky top-0 z-10 flex items-start gap-3 border-b border-divider bg-surface px-4 py-4">
          <div className="min-w-0 flex-1">
            <DialogPrimitive.Title className="m-0 text-lg font-semibold leading-snug">{title}</DialogPrimitive.Title>
            {description ? (
              <DialogPrimitive.Description className="m-0 mt-0.5 text-sm text-secondary">
                {description}
              </DialogPrimitive.Description>
            ) : null}
          </div>
          <DialogPrimitive.Close
            title="Đóng"
            aria-label="Đóng"
            className="-mr-1.5 -mt-1 grid size-8 mobile:size-11 shrink-0 place-items-center rounded-control text-icon hover:bg-selected hover:text-heading"
          >
            <X className="size-4" aria-hidden />
          </DialogPrimitive.Close>
        </div>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

/** The scrolling content of a dialog, between its head and its buttons. */
export function DialogBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('flex min-w-0 flex-col gap-3.5 px-4 py-4 text-sm', className)}>{children}</div>
}

/** The buttons of a dialog, the main one last, kept in view at the bottom while the content scrolls. */
export function DialogFooter({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'sticky bottom-0 mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-divider bg-surface px-4 py-3',
        className,
      )}
    >
      {children}
    </div>
  )
}
