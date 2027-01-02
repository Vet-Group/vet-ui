import { cloneElement, useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent, type PointerEvent, type ReactElement, type ReactNode } from 'react'

type Spot = { 'aria-describedby'?: string }

/** How long the pointer rests before the words come; the focus of the keyboard brings them at once. */
const REST = 350
/** Words with parts of their own (a list) stay this long after the pointer leaves, so it can reach them and scroll. */
const LEAVE = 200
const GAP = 6

/**
 * A few words on what a control does (`.vet-tip`), for a sign without words or a button that is off. They come under the
 * pointer and the keyboard, go with Escape, and lie in the browser's top layer, so no box cuts them. They are in the page only
 * while they show, so a long table of them costs nothing. The control keeps its place in the layout: nothing is drawn round
 * it. A finger sees none of it: nothing may be said only here.
 */
export function Tooltip({ text, children }: { text: ReactNode; children: ReactElement<Spot> }) {
  const id = useId()
  const tip = useRef<HTMLSpanElement>(null)
  const timer = useRef(0)
  const [by, setBy] = useState<Element | null>(null)

  const rich = typeof text !== 'string'
  const hide = () => {
    window.clearTimeout(timer.current)
    setBy(null)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useLayoutEffect(() => {
    const words = tip.current
    if (!by || !words) return
    words.showPopover?.()
    // The wrapper has no box of its own (`contents`): the words stand under the control in it.
    const box = (by.firstElementChild ?? by).getBoundingClientRect()
    const own = words.getBoundingClientRect()
    const left = Math.max(GAP, Math.min(box.left + (box.width - own.width) / 2, document.documentElement.clientWidth - own.width - GAP))
    words.style.left = `${left}px`
    words.style.top = `${box.bottom + GAP + own.height > window.innerHeight ? box.top - GAP - own.height : box.bottom + GAP}px`
  }, [by, text])
  useEffect(() => {
    if (!by) return
    const close = () => setBy(null)
    const moved = (event: Event) => {
      if (!(event.target instanceof Node && tip.current?.contains(event.target))) close()
    }
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', key)
    window.addEventListener('scroll', moved, true)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('scroll', moved, true)
    }
  }, [by])

  return (
    <span
      className="contents"
      onPointerEnter={(event: PointerEvent) => {
        if (event.pointerType === 'touch') return
        const now = event.currentTarget
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setBy(now), REST)
      }}
      onPointerLeave={() => {
        window.clearTimeout(timer.current)
        if (rich) timer.current = window.setTimeout(hide, LEAVE)
        else hide()
      }}
      onPointerDown={(event: PointerEvent) => {
        if (!tip.current?.contains(event.target as Node)) hide()
      }}
      onFocus={(event: FocusEvent) => {
        if (event.target.matches(':focus-visible')) setBy(event.currentTarget)
      }}
      onBlur={hide}
    >
      {by ? cloneElement(children, { 'aria-describedby': [children.props['aria-describedby'], id].filter(Boolean).join(' ') }) : children}
      {by ? (
        <span ref={tip} id={id} role="tooltip" popover="manual" data-rich={rich || undefined} className="vet-tip">
          {text}
        </span>
      ) : null}
    </span>
  )
}
