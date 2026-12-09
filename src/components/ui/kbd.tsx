import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

/** A key to press, written beside what it does: "J", "Enter". */
export function Kbd({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        'inline-block rounded-[4px] border border-b-2 border-line px-[5px] font-mono text-[11px] leading-[1.45] text-muted',
        className,
      )}
      {...props}
    />
  )
}
