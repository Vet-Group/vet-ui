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

interface Fit {
  hidden: number[]
  short: boolean
}

const itemsOf = (bar: HTMLElement) =>
  [...bar.children].filter((child): child is HTMLElement => child instanceof HTMLElement && !child.hasAttribute('data-more'))

/**
 * Which children of a bar have no room, hidden in place. A bar that may wrap hides nothing. The chosen one always stays,
 * then the others from the first; a word or a line between two groups goes with the group after it.
 * With them the widths it read: of the bar, and of each child while all of them stood in it.
 */
export function hideOverflow(bar: HTMLElement): Fit & { width: number; widths: number[] } {
  const items = itemsOf(bar)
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
  const width = bar.clientWidth
  const room = width - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0)
  const widths = items.map((item) => item.offsetWidth)
  more?.style.removeProperty('display')
  if (fits) return { hidden: [], short: false, width, widths }

  const isControl = items.map((item) => item.matches('a, button'))
  const stays = items.map((item) => item.matches(CHOSEN))
  const chosen = widths.reduce((sum, own, index) => sum + (stays[index] ? own + gap : 0), 0)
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
    used += widths[index]! + gap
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
  return { hidden, short, width, widths }
}

/**
 * Keeps a bar fitted, and measures only when something that decides who fits has changed: its children, their words or
 * look, which one is chosen, or a width. A measure makes the browser work out the styles of the whole page, so a render
 * that changes none of these costs none; what `rendered` compares is read from the elements without any layout.
 */
function keepFitted(onFit: (fit: Fit) => void) {
  let bar: HTMLElement | null = null
  let items: HTMLElement[] = []
  let looks: string[] = []
  let width = 0
  let widths: number[] = []
  let watch: ResizeObserver | undefined

  const measure = () => {
    if (!bar) return
    const fit = hideOverflow(bar)
    width = fit.width
    widths = fit.widths
    onFit({ hidden: fit.hidden, short: fit.short })
  }
  // The observer calls this right after a layout, where reading a width costs nothing. It calls once for every element it
  // starts to watch too. A child that is hidden or cut does not show its own width.
  const resized = () => {
    if (!bar) return
    const moved = items.some((item, index) => item.style.display !== 'none' && !('cut' in item.dataset) && item.offsetWidth !== widths[index])
    if (moved || bar.clientWidth !== width) measure()
  }
  return {
    /** After every render. */
    rendered(element: HTMLElement | null) {
      if (!element) return
      const next = itemsOf(element)
      const nextLooks = [element, ...next].map((item) => (item === element ? item.className : `${item.matches(CHOSEN)} ${item.className} ${item.textContent}`))
      if (element === bar && next.length === items.length && next.every((item, index) => item === items[index]) && nextLooks.every((look, index) => look === looks[index])) return
      const before = bar ? [bar, ...items] : []
      const now = [element, ...next]
      for (const gone of before) if (!now.includes(gone)) watch?.unobserve(gone)
      for (const added of now) if (!before.includes(added)) watch?.observe(added)
      bar = element
      items = next
      looks = nextLooks
      measure()
    },
    start() {
      if (typeof ResizeObserver === 'undefined') return
      watch = new ResizeObserver(resized)
      for (const element of bar ? [bar, ...items] : []) watch.observe(element)
    },
    stop() {
      watch?.disconnect()
      watch = undefined
    },
  }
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
  const [{ hidden, short }, setFit] = useState<Fit>({ hidden: [], short: false })
  const [open, setOpen] = useState(false)
  const [row] = useState(() => keepFitted((next) => setFit((was) => (was.short === next.short && was.hidden.join() === next.hidden.join() ? was : next))))
  useLayoutEffect(() => row.rendered(bar.current))
  useEffect(() => {
    row.start()
    return row.stop
  }, [row])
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
