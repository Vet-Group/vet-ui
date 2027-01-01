import * as PopoverPrimitive from '@radix-ui/react-popover'
import type { ComponentProps } from 'react'
import { cn } from '../../lib/cn'

/**
 * Popover of shadcn/ui (`npx shadcn add popover`) on the Radix primitive, in the Workspace's tokens: a surface card with
 * a thin line and the shadow of a pop-up. Radix brings the focus handling, Escape and a click outside to close it.
 */
export const Popover = PopoverPrimitive.Root
export const PopoverTrigger = PopoverPrimitive.Trigger
export const PopoverClose = PopoverPrimitive.Close

export function PopoverContent({ className, align = 'start', sideOffset = 6, ...props }: ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align={align}
        sideOffset={sideOffset}
        collisionPadding={16}
        className={cn('animate-fade-in z-50 max-h-(--radix-popover-content-available-height) max-w-[calc(100vw-32px)] origin-(--radix-popover-content-transform-origin) overflow-y-auto overflow-x-hidden rounded-card border border-line bg-surface text-heading shadow-pop outline-none', className)}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
}
