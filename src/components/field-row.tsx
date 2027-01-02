import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../lib/cn'

/** none: a plain row; info: a box set apart from the changes (the reason of a request); warn: a field that changes. */
export type FieldRowTone = 'none' | 'info' | 'warn'

/** The label in a fixed column, the value to its right. Every tone has the same box, so those of a dialog line up. */
export const FIELD_ROW = 'grid grid-cols-[88px_minmax(0,1fr)] gap-x-3 rounded-control px-2.5 py-1.5'

const BOX: Record<FieldRowTone, string> = {
  none: '',
  info: 'bg-info-bg text-heading',
  warn: 'bg-warn-bg text-heading shadow-[inset_3px_0_0_var(--vet-warning)]',
}

const LABEL: Record<FieldRowTone, string> = {
  none: 'text-secondary',
  info: 'font-medium text-info',
  warn: 'font-medium text-heading',
}

/**
 * A label and its value on one line. A long or multi-line value wraps inside the value column, never under the label.
 * `as="section"` with an `aria-label` makes the row a landmark of its own (a reason box).
 */
export function FieldRow({
  label,
  tone = 'none',
  as: Tag = 'div',
  valueClassName,
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLElement> & {
  label: ReactNode
  tone?: FieldRowTone
  as?: 'div' | 'section'
  valueClassName?: string
  children: ReactNode
}) {
  return (
    <Tag data-tone={tone} className={cn(FIELD_ROW, BOX[tone], className)} {...rest}>
      <span className={LABEL[tone]}>{label}</span>
      <div className={cn('min-w-0 [overflow-wrap:anywhere]', valueClassName)}>{children}</div>
    </Tag>
  )
}
