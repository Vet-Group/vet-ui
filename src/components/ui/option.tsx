import type { ComponentProps, ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** The card of a choice: a thin line, the accent once its input is checked, faded while it cannot be taken. */
export const optionClass = cn(
  'flex min-w-0 cursor-pointer items-start gap-2.5 rounded-control border border-line px-3 py-2.5 text-[13.5px]',
  'has-[:checked]:border-accent has-[:checked]:bg-accent-soft',
  'has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-55',
)

/**
 * One choice of a radio group or a list of checkboxes, drawn as a card: the native input, its words in bold and a line
 * under them. The chosen card takes the accent; a choice that cannot be taken is faded and says why in `detail`.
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
      <input type={type} className="mt-[3px] size-4 shrink-0 accent-accent" {...input} />
      <span className="min-w-0 break-words">
        <span className="font-semibold">{label}</span>
        {detail ? <span className="block text-[12.5px] text-muted">{detail}</span> : null}
      </span>
    </label>
  )
}
