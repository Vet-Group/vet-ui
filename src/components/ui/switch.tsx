import type { ComponentProps } from 'react'
import { cn } from '../../lib/cn'

/**
 * A switch (`.vet-switch`): grey while off, navy while on, its knob slides. Its state is in `aria-checked`, its name in
 * `aria-label` or a label that points at it. It only reports the press: the screen says what is on.
 */
export function Switch({ checked, className, ...props }: { checked: boolean } & Omit<ComponentProps<'button'>, 'type' | 'role' | 'aria-checked'>) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={cn('vet-switch', className)}
      {...props}
    />
  )
}
