import { cn } from '../../lib/cn'

/** The bar under a set of tabs: a thin line, scrolling sideways when the tabs do not fit. The line is a shadow inside the
 * bar, not a border the tabs overlap, so nothing spills a pixel below and a classic scrollbar never shows upright. */
export const tabBarClass = 'vet-tabs flex gap-1 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--color-line)]'

/** One tab: muted words, and the one in view red with a red line under it (V5.1 F3); in the look "glass" navy, sunk into the bar. */
export function tabClass(active: boolean): string {
  return cn(
    'vet-tab inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 text-sm font-medium hover:no-underline mobile:min-h-11',
    active ? 'vet-tab-on border-accent text-accent hover:text-accent' : 'border-transparent text-secondary hover:text-heading',
  )
}
