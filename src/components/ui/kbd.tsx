import type { HTMLAttributes } from 'react'
import { isGlass } from '../../lib/colours'
import { cn } from '../../lib/cn'

/** A key to press, written beside what it does: "J", "Enter". */
export function Kbd({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        'inline-block rounded-sm border border-b-2 border-line px-1 font-mono text-xs leading-[1.45] text-secondary',
        isGlass() && 'border-b',
        className,
      )}
      {...props}
    />
  )
}
