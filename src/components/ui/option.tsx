import type { ComponentProps, ReactNode } from 'react'
import { isGlass } from '../../lib/colours'
import { cn } from '../../lib/cn'

/** The card of a choice: a thin line, the accent once its input is checked, faded while it cannot be taken. */
export const optionClass = cn(
  'flex min-w-0 cursor-pointer items-start gap-2.5 rounded-control border border-line px-3 py-2.5 text-sm',
  'has-[:checked]:border-accent has-[:checked]:bg-accent-soft',
  'has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-55',
)

/* The look "glass" greys a choice that cannot be taken, in place of fading it. */
const GLASS_OFF = 'has-[:disabled]:opacity-100 has-[:disabled]:bg-divider has-[:disabled]:text-secondary'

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
    <label className={cn(optionClass, isGlass() && GLASS_OFF, className)}>
      <input type={type} className="mt-1 size-4 shrink-0 accent-accent" {...input} />
      <span className="min-w-0 break-words">
        <span className="font-semibold">{label}</span>
        {detail ? <span className="block text-sm text-secondary">{detail}</span> : null}
      </span>
    </label>
  )
}
