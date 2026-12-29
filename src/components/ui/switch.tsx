import type { ComponentProps } from 'react'
import { cn } from '../../lib/cn'

/**
 * A switch, 36x20: a control's pane while off, green while on. Its state is in `aria-checked`, its name in `aria-label` or
 * a label that points at it. It only reports the press: the screen says what is on.
 */
export function Switch({ checked, className, ...props }: { checked: boolean } & Omit<ComponentProps<'button'>, 'type' | 'role' | 'aria-checked'>) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-pill border transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'border-transparent bg-success' : 'border-control-line bg-surface',
        className,
      )}
      {...props}
    >
      <span aria-hidden className={cn('block size-3.5 rounded-pill transition-transform', checked ? 'translate-x-4.5 bg-on-accent' : 'translate-x-0.5 bg-control-line')} />
    </button>
  )
}
