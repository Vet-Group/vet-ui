import type { KeyboardEvent, ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** The bar under a set of tabs: a thin line, scrolling sideways when the tabs do not fit. The line is a shadow inside the
 * bar, not a border the tabs overlap, so nothing spills a pixel below and a classic scrollbar never shows upright. */
export const tabBarClass = 'vet-tabs flex gap-1 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--color-line)]'

/** One tab: muted words, and the one in view red with a red line under it (V5.1 F3); in the look "glass" navy, sunk into the bar. */
export function tabClass(active: boolean): string {
  return cn(
    'vet-tab inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 text-sm font-medium hover:no-underline focus-visible:-outline-offset-3! mobile:min-h-11',
    active ? 'vet-tab-on border-accent text-accent hover:text-accent' : 'border-transparent text-secondary hover:text-heading',
  )
}

/** The ids that tie a tab of `Tabs` to its panel; `base` is the `id` of the bar. */
export const tabIds = (base: string, key: string) => ({ tab: `${base}-tab-${key}`, panel: `${base}-panel-${key}` })

export interface TabItem<K extends string> {
  key: K
  /** The words of the tab, and what follows them, e.g. a count. */
  label: ReactNode
}

/**
 * A bar of tabs. The Tab key stops on the one in view; Left and Right go to the next tab, round the ends, Home and End to the
 * first and the last, and the tab reached is shown at once; with `loads` it is shown by Enter, Space or a click, so passing a
 * tab reads nothing. With an `id` each tab names its panel, which takes
 * `tabIds(id, key).panel` and `role="tabpanel"`.
 */
export function Tabs<K extends string>({
  label,
  tabs,
  value,
  onChange,
  loads = false,
  id,
  className,
}: {
  /** Name of the bar for a screen reader. */
  label: string
  tabs: readonly TabItem<K>[]
  value: K
  onChange: (key: K) => void
  /** A panel reads its data as it is shown. */
  loads?: boolean
  id?: string
  className?: string
}) {
  const at = tabs.findIndex((tab) => tab.key === value)
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const last = tabs.length - 1
    const to = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[event.key]
    const next = to === undefined ? undefined : tabs[to]
    if (to === undefined || !next) return
    event.preventDefault()
    event.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role="tab"]')[to]?.focus()
    if (!loads && next.key !== value) onChange(next.key)
  }
  return (
    <div role="tablist" aria-label={label} className={cn(tabBarClass, className)}>
      {tabs.map((tab, index) => {
        const on = tab.key === value
        const ids = id === undefined ? undefined : tabIds(id, tab.key)
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            id={ids?.tab}
            aria-selected={on}
            aria-controls={on ? ids?.panel : undefined}
            tabIndex={index === Math.max(0, at) ? 0 : -1}
            onClick={() => onChange(tab.key)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={tabClass(on)}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
