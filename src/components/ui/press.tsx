import type { ComponentProps } from 'react'
import { cn } from '../../lib/cn'

/**
 * A press that is not a button to look at: a whole row or card that opens, a day of a calendar, words that open something
 * (`link`: underlined). `inline`: words inside a line of text; a phone does not make the line taller, the press reaches past the words instead. It draws nothing of its own; the ring of the keyboard is the one of the page. Anything that looks like a button
 * is a `Button`, a filter a chip (`chipClass`).
 */
export function Press({ link = false, inline = false, type = 'button', className, ...props }: ComponentProps<'button'> & { link?: boolean; inline?: boolean }) {
  return (
    <button
      type={type}
      data-inline={inline || undefined}
      className={cn('cursor-pointer disabled:cursor-not-allowed', link && 'text-left underline decoration-line-strong underline-offset-2 hover:decoration-current', className)}
      {...props}
    />
  )
}
