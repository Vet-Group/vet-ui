import { ChevronDown } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { Popover, PopoverContent, PopoverTrigger } from './popover'
import { tabClass } from './tabs'

/** Room kept for "Thêm (n)"; the button is this wide whatever its number, so counting never moves the row. */
const MORE_WIDTH = 112
/** The room of "+n", the same button beside a chosen tab too long for the words. */
const SHORT_WIDTH = 64
const CHOSEN = '[aria-current]:not([aria-current="false"]), [aria-selected="true"], [aria-pressed="true"]'

/**
 * Which children of a bar have no room, hidden in place. A bar that may wrap hides nothing. The chosen one always stays,
 * then the others from the first; a word or a line between two groups goes with the group after it.
 */
export function hideOverflow(bar: HTMLElement): { hidden: number[]; short: boolean } {
  const items = [...bar.children].filter((child): child is HTMLElement => child instanceof HTMLElement && !child.hasAttribute('data-more'))
  const more = bar.querySelector<HTMLElement>(':scope > [data-more]')
  for (const item of items) {
    item.style.removeProperty('display')
    item.style.removeProperty('max-width')
    item.removeAttribute('data-cut')
  }
  if (more) more.style.display = 'none'
  const style = getComputedStyle(bar)
  const fits = style.flexWrap === 'wrap' || bar.scrollWidth <= bar.clientWidth + 1
  const gap = parseFloat(style.columnGap) || 0
  const room = bar.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0)
  const widths = items.map((item) => item.offsetWidth + gap)
  more?.style.removeProperty('display')
  if (fits) return { hidden: [], short: false }

  const isControl = items.map((item) => item.matches('a, button'))
  const stays = items.map((item) => item.matches(CHOSEN))
  const chosen = widths.reduce((sum, width, index) => sum + (stays[index] ? width : 0), 0)
  const short = chosen + MORE_WIDTH > room
  // A chosen one wider than the bar is cut, its whole name on hover (theme.css, [data-cut]).
  items.forEach((item, index) => {
    if (!stays[index] || chosen + SHORT_WIDTH <= room) return
    item.style.maxWidth = `${Math.max(0, room - SHORT_WIDTH - gap)}px`
    item.dataset.cut = ''
    item.title ||= item.textContent ?? ''
  })
  let used = chosen + (short ? SHORT_WIDTH : MORE_WIDTH)
  for (let index = 0; index < items.length; index++) {
    if (stays[index]) continue
    used += widths[index]!
    if (used > room) break
    stays[index] = true
  }
  const hidden: number[] = []
  items.forEach((item, index) => {
    const next = isControl.indexOf(true, index)
    if (stays[index] && (isControl[index] || (next >= 0 && stays[next]))) return
    item.style.display = 'none'
    if (isControl[index]) hidden.push(index)
  })
  return { hidden, short }
}

/** The same children again, in the menu: only those the bar has no room for. */
function Rest({ hidden, children }: { hidden: number[]; children: ReactNode }) {
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    ;[...(list.current?.children ?? [])].forEach((child, index) => {
      if (child instanceof HTMLElement) child.style.display = hidden.includes(index) ? '' : 'none'
    })
  })
  return (
    <div
      ref={list}
      className="grid gap-0.5 [&>*]:m-0! [&>*]:flex! [&>*]:h-auto! [&>*]:min-h-11! [&>*]:w-full! [&>*]:min-w-0! [&>*]:items-center! [&>*]:justify-start! [&>*]:whitespace-normal! [&>*]:rounded-md! [&>*]:border-0! [&>*]:bg-transparent! [&>*]:px-3! [&>*]:text-left! [&>*]:text-heading! [&>*:hover]:bg-selected!"
    >
      {children}
    </div>
  )
}

type OneRowProps = Omit<ComponentProps<'div'>, 'ref'> & {
  as?: 'div' | 'nav'
  /** The look of "Thêm (n)": a tab beside tabs, a pill beside chips. */
  look?: 'tabs' | 'chips'
}

/**
 * A row of tabs, chips or buttons that never scrolls sideways: those without room go into "Thêm (n)",
 * which opens them in a list; the chosen one always stays in the row. Its children are links and buttons, with words or
 * lines between them. A row that may wrap (`flex-wrap`) wraps as before, e.g. `flex-wrap mobile:flex-nowrap`.
 */
export function OneRow({ as: Bar = 'div', look = 'chips', className, children, ...props }: OneRowProps) {
  const bar = useRef<HTMLElement | null>(null)
  const [{ hidden, short }, setFit] = useState<{ hidden: number[]; short: boolean }>({ hidden: [], short: false })
  const [open, setOpen] = useState(false)
  const [measure] = useState(() => () => {
    if (!bar.current) return
    const next = hideOverflow(bar.current)
    setFit((was) => (was.short === next.short && was.hidden.join() === next.hidden.join() ? was : next))
  })
  // After every render: a new count or another chosen tab changes who fits.
  useLayoutEffect(measure)
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined' || !bar.current) return
    const watch = new ResizeObserver(measure)
    watch.observe(bar.current)
    for (const child of bar.current.children) watch.observe(child)
    return () => watch.disconnect()
  })
  return (
    <Bar
      {...props}
      ref={(element: HTMLElement | null) => {
        bar.current = element
      }}
      className={cn('flex min-w-0 [&>*]:shrink-0', className)}
    >
      {children}
      {hidden.length ? (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              data-more=""
              aria-label={short ? `Thêm (${hidden.length})` : undefined}
              style={{ width: short ? SHORT_WIDTH : MORE_WIDTH }}
              className={cn(
                look === 'tabs'
                  ? tabClass(false)
                  : 'inline-flex min-h-8 items-center gap-1.5 rounded-pill border border-line bg-surface px-3 text-sm text-heading hover:bg-selected mobile:min-h-11',
                'justify-center whitespace-nowrap px-1',
              )}
            >
              {short ? `+${hidden.length}` : `Thêm (${hidden.length})`}
              <ChevronDown className="size-4 shrink-0" aria-hidden />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="w-[280px] p-1"
            onClick={(event) => {
              if (event.target instanceof Element && event.target.closest('a, button')) setOpen(false)
            }}
          >
            <Rest hidden={hidden}>{children}</Rest>
          </PopoverContent>
        </Popover>
      ) : null}
    </Bar>
  )
}

/** The bar under a set of tabs, one row at any width. */
export function TabBar({ className, ...props }: Omit<OneRowProps, 'look'>) {
  return <OneRow look="tabs" className={cn('gap-1 shadow-[inset_0_-1px_0_var(--color-line)]', className)} {...props} />
}
