import { cn } from '../../lib/cn'

/** The bar under a set of tabs: a thin line, scrolling sideways when the tabs do not fit. The line is a shadow inside the
 * bar, not a border the tabs overlap, so nothing spills a pixel below and a classic scrollbar never shows upright. */
export const tabBarClass = 'flex gap-1 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--color-line)]'

/** One tab: muted words, and the one in view in ink with the accent line under it. */
export function tabClass(active: boolean): string {
  return cn(
    'inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 text-[13.5px] hover:no-underline mobile:min-h-11',
    active ? 'border-accent font-semibold text-fg' : 'border-transparent font-medium text-muted hover:text-fg',
  )
}
