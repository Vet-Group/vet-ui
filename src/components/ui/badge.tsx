import { cva, type VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn'
import { lookRules } from '../../lib/colours'

/**
 * The tag of a state (`.vet-tag` in styles/elements.css): 12px words after a dot, on a pale ground of the tone, with no line. A
 * plain fact is not a tag but words (`Kind`); `line` is such a fact where it must keep the shape. critical, blocked and
 * attention are the three severities (red is only for real danger); danger, warn and neutral are the same under older names.
 */
const badge = cva(
  'vet-tag inline-flex max-w-full items-center gap-1.5 whitespace-nowrap px-2 py-0.5 text-xs leading-4.5',
  {
    variants: {
      tone: {
        critical: '',
        blocked: '',
        attention: '',
        danger: '',
        warn: '',
        success: '',
        info: '',
        review: '',
        neutral: '',
        line: '',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
)

const STEP_TONES = { new: 'info', doing: 'review', wait: 'warn', off: 'neutral' } as const

export type Tone = NonNullable<VariantProps<typeof badge>['tone']>

/** The tones a status of work is said in; a severity, a finished state and a plain fact keep their own look. */
const STEPPED: Tone[] = ['neutral', 'info', 'review', 'warn', 'attention']

/** `dot`: words after a dot of the tone instead of a filled tag, for a reason that stands beside a state. */
export function Badge({ className, tone, dot = false, children, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badge> & { dot?: boolean }) {
  const parts = Array.isArray(children) ? children : [children]
  const words = parts.every((part) => typeof part === 'string' || typeof part === 'number') ? parts.join('') : ''
  const step = !dot && STEPPED.includes(tone ?? 'neutral') ? lookRules().stepOf?.(words) : undefined
  // The words of a step say its tone: new blue, under way violet, waiting amber, off grey.
  const shown = step ? STEP_TONES[step] : (tone ?? 'neutral')
  return (
    <span className={cn(badge(), className)} data-tag={shown} data-dot={dot ? '' : undefined} {...props}>
      {children}
    </span>
  )
}

/** The tone of an item's state: stopped and waiting amber, ready and done green, at the supplier blue, the rest neutral grey. */
export const STATE_TONES: Record<string, Tone> = {
  Blocked: 'blocked',
  New: 'warn',
  Ready: 'success',
  Allocated: 'info',
  Sent: 'info',
  Shipped: 'info',
  Done: 'success',
  Cancelled: 'neutral',
}
