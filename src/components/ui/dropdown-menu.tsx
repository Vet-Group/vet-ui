import * as DropdownPrimitive from '@radix-ui/react-dropdown-menu'
import { Check } from 'lucide-react'
import type { ComponentProps } from 'react'
import { useClosingLayer } from '../../lib/closing-layer'
import { cn } from '../../lib/cn'

/**
 * Dropdown menu of shadcn/ui (`npx shadcn add dropdown-menu`) on the Radix primitive, in the Workspace's tokens:
 * surface with a line border, radius 8px, the selected tone on the highlighted row.
 */
export const DropdownMenu = DropdownPrimitive.Root
export const DropdownMenuTrigger = DropdownPrimitive.Trigger
export const DropdownMenuRadioGroup = DropdownPrimitive.RadioGroup

export function DropdownMenuContent({
  className,
  sideOffset = 6,
  ...props
}: ComponentProps<typeof DropdownPrimitive.Content>) {
  const { layerRef } = useClosingLayer()
  return (
    <DropdownPrimitive.Portal>
      <DropdownPrimitive.Content
        ref={layerRef}
        sideOffset={sideOffset}
        className={cn(
          'motion-menu z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-[220px] origin-(--radix-dropdown-menu-content-transform-origin) overflow-y-auto overflow-x-hidden rounded-card border border-line bg-surface p-1 text-sm text-heading shadow-pop',
          className,
        )}
        {...props}
      />
    </DropdownPrimitive.Portal>
  )
}

const row =
  'flex w-full cursor-default select-none items-center gap-2 rounded-md px-2.5 py-1.5 outline-none mobile:min-h-11 hover:no-underline data-[disabled]:opacity-50 data-[highlighted]:bg-selected'

export function DropdownMenuItem({ className, ...props }: ComponentProps<typeof DropdownPrimitive.Item>) {
  return <DropdownPrimitive.Item className={cn(row, className)} {...props} />
}

/** A choice in a group: the check sits on the left of the selected one; the others keep the same room so the words line up. */
export function DropdownMenuRadioItem({
  className,
  children,
  ...props
}: ComponentProps<typeof DropdownPrimitive.RadioItem>) {
  return (
    <DropdownPrimitive.RadioItem className={cn(row, className)} {...props}>
      <span className="grid size-4 shrink-0 place-items-center">
        <DropdownPrimitive.ItemIndicator>
          <Check className="size-4" aria-hidden />
        </DropdownPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownPrimitive.RadioItem>
  )
}

/** A choice that is on or off on its own, with the same check and room as a choice in a group. */
export function DropdownMenuCheckboxItem({
  className,
  children,
  ...props
}: ComponentProps<typeof DropdownPrimitive.CheckboxItem>) {
  return (
    <DropdownPrimitive.CheckboxItem className={cn(row, className)} {...props}>
      <span className="grid size-4 shrink-0 place-items-center">
        <DropdownPrimitive.ItemIndicator>
          <Check className="size-4" aria-hidden />
        </DropdownPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownPrimitive.CheckboxItem>
  )
}

export function DropdownMenuLabel({ className, ...props }: ComponentProps<typeof DropdownPrimitive.Label>) {
  return <DropdownPrimitive.Label className={cn('px-2.5 py-1.5 text-xs leading-4 text-secondary', className)} {...props} />
}

export function DropdownMenuSeparator({ className, ...props }: ComponentProps<typeof DropdownPrimitive.Separator>) {
  return <DropdownPrimitive.Separator className={cn('-mx-1 my-1 h-px bg-divider', className)} {...props} />
}
