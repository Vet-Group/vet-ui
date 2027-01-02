import type { ComponentProps } from 'react'
import { cn } from '../../lib/cn'

/**
 * A press that is not a button to look at: a whole row or card that opens, a day of a calendar, words that open something
 * (`link`: underlined). It draws nothing of its own; the ring of the keyboard is the one of the page. Anything that looks like a button
 * is a `Button`, a filter a chip (`chipClass`).
 */
export function Press({ link = false, type = 'button', className, ...props }: ComponentProps<'button'> & { link?: boolean }) {
  return (
    <button
      type={type}
      className={cn('cursor-pointer disabled:cursor-not-allowed', link && 'text-left underline decoration-line-strong underline-offset-2 hover:decoration-current', className)}
      {...props}
    />
  )
}
