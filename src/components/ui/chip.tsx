import { cn } from '../../lib/cn'

/**
 * A round button that filters or switches (`.vet-chip`): pale, and deeper with a tick before its words while it is chosen. The
 * element says so too: `aria-pressed` on a button, `aria-current` on a link.
 */
export function chipClass(on: boolean, className?: string): string {
  return cn(
    'vet-chip inline-flex min-h-8 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 text-sm mobile:min-h-11',
    on && 'vet-chip-on',
    className,
  )
}
