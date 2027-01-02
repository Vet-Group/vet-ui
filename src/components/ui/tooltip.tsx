import { cloneElement, useEffect, useId, useRef, type FocusEvent, type PointerEvent, type ReactElement, type ReactNode } from 'react'

type Spot = { 'aria-describedby'?: string }

/** How long the pointer rests before the words come; the focus of the keyboard brings them at once. */
const REST = 350

/**
 * A few words on what a control does (`.vet-tip`), for a sign without words or a button that is off. They come under the
 * pointer and the keyboard, go with Escape, and lie in the browser's top layer, so no box cuts them. The control keeps its place in
 * the layout: nothing is drawn round it. A finger sees none of it:
 * nothing may be said only here.
 */
export function Tooltip({ text, children }: { text: ReactNode; children: ReactElement<Spot> }) {
  const id = useId()
  const tip = useRef<HTMLSpanElement>(null)
  const timer = useRef(0)

  const hide = () => {
    window.clearTimeout(timer.current)
    if (tip.current?.matches(':popover-open')) tip.current.hidePopover()
  }
  const show = (by: Element) => {
    const words = tip.current
    if (!words?.showPopover || !by.isConnected) return
    words.showPopover()
    // The wrapper has no box of its own (`contents`): the words stand under the control in it.
    const box = (by.firstElementChild ?? by).getBoundingClientRect()
    const own = words.getBoundingClientRect()
    const gap = 6
    const left = Math.max(gap, Math.min(box.left + (box.width - own.width) / 2, document.documentElement.clientWidth - own.width - gap))
    words.style.left = `${left}px`
    words.style.top = `${box.bottom + gap + own.height > window.innerHeight ? box.top - gap - own.height : box.bottom + gap}px`
  }
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide()
    }
    window.addEventListener('keydown', close)
    window.addEventListener('scroll', hide, true)
    return () => {
      hide()
      window.removeEventListener('keydown', close)
      window.removeEventListener('scroll', hide, true)
    }
  }, [])

  return (
    <span
      className="contents"
      onPointerEnter={(event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return
        const by = event.currentTarget
        timer.current = window.setTimeout(() => show(by), REST)
      }}
      onPointerLeave={hide}
      onPointerDown={hide}
      onFocus={(event: FocusEvent) => {
        if (event.target.matches(':focus-visible')) show(event.currentTarget)
      }}
      onBlur={hide}
    >
      {cloneElement(children, { 'aria-describedby': [children.props['aria-describedby'], id].filter(Boolean).join(' ') })}
      <span ref={tip} id={id} role="tooltip" popover="manual" className="vet-tip">
        {text}
      </span>
    </span>
  )
}
