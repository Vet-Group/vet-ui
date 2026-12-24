import { cva, type VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

/**
 * Status tags (V5.1 F3): 12px medium words with 4px and 8px around them and 4px corners, on a soft tone, with no line except `line` (a plain fact, such as a store).
 * critical, blocked and attention are the three severities (red is only for real danger); danger, warn and neutral are
 * the same colours under their older names.
 */
const badge = cva(
  'inline-flex max-w-full items-center gap-1 whitespace-nowrap rounded-sm px-2 py-1 text-xs leading-4.5 font-medium',
  {
    variants: {
      tone: {
        critical: 'bg-critical-bg text-critical',
        blocked: 'bg-blocked-bg text-blocked',
        attention: 'bg-attention-bg text-attention',
        danger: 'bg-danger-bg text-danger-strong',
        warn: 'bg-warn-bg text-warn',
        success: 'bg-success-bg text-success',
        info: 'bg-info-bg text-info',
        review: 'bg-review-bg text-review',
        neutral: 'bg-neutral-bg text-neutral',
        line: 'bg-transparent text-heading shadow-[inset_0_0_0_1px_var(--color-line)]',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
)

export type Tone = NonNullable<VariantProps<typeof badge>['tone']>

export function Badge({ className, tone, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badge>) {
  return <span className={cn(badge({ tone }), className)} {...props} />
}

/** The tone of an item's state: stopped red, waiting amber, ready green, at the supplier blue, the rest neutral grey. */
export const STATE_TONES: Record<string, Tone> = {
  Blocked: 'critical',
  New: 'warn',
  Ready: 'success',
  Allocated: 'info',
  Sent: 'info',
  Shipped: 'info',
  Done: 'neutral',
  Cancelled: 'neutral',
}
