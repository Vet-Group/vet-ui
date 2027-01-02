import type { ComponentProps, ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** The pane of a choice (`.vet-option`): deeper with a navy bar once its input is checked, grey while it cannot be taken. */
export const optionClass = 'vet-option flex min-w-0 items-start gap-2.5 px-3 py-2.5 text-sm'

/**
 * One choice of a radio group or a list of checkboxes, drawn as a card: the native input, its words in bold and a line
 * under them. A choice that cannot be taken is grey and says why in `detail`.
 */
export function Option({
  label,
  detail,
  className,
  type = 'radio',
  ...input
}: Omit<ComponentProps<'input'>, 'type'> & { type?: 'radio' | 'checkbox'; label: ReactNode; detail?: ReactNode }) {
  return (
    <label className={cn(optionClass, className)}>
      <input type={type} className="mt-0.5" {...input} />
      <span className="min-w-0 break-words">
        <span className="font-semibold">{label}</span>
        {detail ? <span className="block text-sm text-secondary">{detail}</span> : null}
      </span>
    </label>
  )
}
