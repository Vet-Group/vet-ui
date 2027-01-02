import type { ComponentProps, ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** One of a few choices in words: the browser's own input, its words beside it, 44px to touch on a phone. In a pane: `Option`. */
export function Radio({ label, className, ...input }: Omit<ComponentProps<'input'>, 'type'> & { label: ReactNode }) {
  return (
    <label className={cn('inline-flex min-h-8 items-center gap-2 text-sm mobile:min-h-11', input.disabled ? 'cursor-not-allowed text-secondary' : 'cursor-pointer', className)}>
      <input type="radio" {...input} />
      {label}
    </label>
  )
}
