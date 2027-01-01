import { cn } from '../../lib/cn'

/**
 * A round button that filters or switches: a control like the others, and pale blue in a navy line while it is chosen, as the
 * chosen option of a toggle (`ink` of Button). The element says so too: `aria-pressed` on a button, `aria-current` on a link.
 */
export function chipClass(on: boolean, className?: string): string {
  return cn(
    'inline-flex min-h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill border px-3 text-sm font-medium transition-colors hover:no-underline disabled:cursor-not-allowed disabled:border-divider disabled:bg-divider disabled:text-fg mobile:min-h-11',
    on ? 'border-navy-100 bg-navy-100 font-semibold text-heading' : 'border-control-line bg-surface text-heading hover:bg-selected',
    className,
  )
}
