import { cva, type VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn'
import { isGlass, lookRules } from '../../lib/colours'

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

/** The tones a status of work is said in; a severity, a finished state and a plain fact keep their own look. */
const STEPPED: Tone[] = ['neutral', 'info', 'review', 'warn', 'attention']

/* The look "glass": theme.css draws a tag from its tone (`data-tag`), whatever ground a screen gave it. */
const GLASS = 'py-0.5 shadow-tag'

/** `dot`: words after a dot of the tone instead of a filled tag, for a reason that stands beside a state. */
export function Badge({ className, tone, dot = false, children, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badge> & { dot?: boolean }) {
  const glass = isGlass()
  const parts = Array.isArray(children) ? children : [children]
  const words = parts.every((part) => typeof part === 'string' || typeof part === 'number') ? parts.join('') : ''
  const step = glass && !dot && STEPPED.includes(tone ?? 'neutral') ? lookRules().stepOf?.(words) : undefined
  return (
    <span className={cn(badge({ tone: step === 'off' ? 'neutral' : tone }), glass && GLASS, className)} data-tag={glass ? (step === 'off' ? 'neutral' : (tone ?? 'neutral')) : undefined} data-step={step === 'off' ? undefined : step} data-dot={glass && dot ? '' : undefined} {...props}>
      {children}
    </span>
  )
}

/** The tone of an item's state: stopped red, waiting amber, ready green, at the supplier blue, the rest neutral grey.
 *  In the look "glass" a stopped one waits in amber and a done one is green. */
export const STATE_TONES: Record<string, Tone> = {
  get Blocked(): Tone {
    return isGlass() ? 'blocked' : 'critical'
  },
  New: 'warn',
  Ready: 'success',
  Allocated: 'info',
  Sent: 'info',
  Shipped: 'info',
  get Done(): Tone {
    return isGlass() ? 'success' : 'neutral'
  },
  Cancelled: 'neutral',
}
