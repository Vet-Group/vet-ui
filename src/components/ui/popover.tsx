import * as PopoverPrimitive from '@radix-ui/react-popover'
import type { ComponentProps } from 'react'
import { useClosingLayer } from '../../lib/closing-layer'
import { cn } from '../../lib/cn'

/**
 * Popover of shadcn/ui (`npx shadcn add popover`) on the Radix primitive, in the Workspace's tokens: a surface card with
 * a thin line and the shadow of a pop-up. Radix brings the focus handling, Escape and a click outside to close it.
 */
export const Popover = PopoverPrimitive.Root
export const PopoverTrigger = PopoverPrimitive.Trigger
export const PopoverClose = PopoverPrimitive.Close

export function PopoverContent({ className, align = 'start', sideOffset = 6, onCloseAutoFocus, ...props }: ComponentProps<typeof PopoverPrimitive.Content>) {
  const { layerRef, onCloseAutoFocus: onceOnly } = useClosingLayer({ giveBack: true })
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        ref={layerRef}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event)
          onceOnly(event)
        }}
        align={align}
        sideOffset={sideOffset}
        collisionPadding={16}
        className={cn('motion-float z-50 max-h-(--radix-popover-content-available-height) max-w-[calc(100vw-32px)] origin-(--radix-popover-content-transform-origin) overflow-y-auto overflow-x-hidden rounded-card border border-line bg-surface text-heading shadow-pop outline-none', className)}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
}
