import { useLayoutEffect, useRef, type RefObject } from 'react'

/** The choice in view, however its element says it. */
const CHOSEN = '[aria-pressed="true"], [aria-checked="true"], [aria-selected="true"], [aria-current]:not([aria-current="false"]), .vet-tray-on'
/** How far an edge with more behind it fades. */
const FADE = 24

/** Says on the tray how much of each edge fades (`.vet-tray[data-fade]`): nothing at an end, nothing where all of it fits. */
export function fadeEdges(tray: HTMLElement): void {
  const rest = tray.scrollWidth - tray.clientWidth - tray.scrollLeft
  const start = tray.scrollLeft > 1 ? FADE : 0
  const end = rest > 1 ? FADE : 0
  tray.toggleAttribute('data-fade', start + end > 0)
  tray.style.setProperty('--fade-start', `${start}px`)
  tray.style.setProperty('--fade-end', `${end}px`)
}

/**
 * Keeps the chosen one of a tray that scrolls in its middle: when it opens, when the choice changes, and when a width does (the
 * font that comes after the first picture, a phone that is turned) until a person has moved the tray.
 */
export function useTray(ref: RefObject<HTMLElement | null>, chosen: string, entries: number): void {
  /** Where the tray was put. */
  const put = useRef(0)
  const opened = useRef(false)
  useLayoutEffect(() => {
    // As it opens the observer puts it: its first report comes before the first picture, once the page is laid out. Measured
    // here instead, every tray has the browser lay out the whole page in the middle of drawing it.
    const first = !opened.current
    opened.current = true
    if (first && typeof ResizeObserver !== 'undefined') return
    if (ref.current) put.current = showChosen(ref.current)
  }, [ref, chosen, entries])
  useLayoutEffect(() => {
    const tray = ref.current
    if (!tray) return
    const again = () => fadeEdges(tray)
    tray.addEventListener('scroll', again, { passive: true })
    const watch =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            if (Math.abs(tray.scrollLeft - put.current) <= 1) put.current = showChosen(tray)
            else fadeEdges(tray)
          })
    watch?.observe(tray)
    for (const entry of tray.children) watch?.observe(entry)
    return () => {
      tray.removeEventListener('scroll', again)
      watch?.disconnect()
    }
  }, [ref, entries])
}

/** Puts the chosen one in the middle, where the browser lets it, and says where the tray stands then. */
function showChosen(tray: HTMLElement): number {
  const on = tray.querySelector<HTMLElement>(CHOSEN)
  // The tray alone moves: `scrollIntoView` would move the page too.
  if (on && tray.scrollWidth > tray.clientWidth) {
    const box = on.getBoundingClientRect()
    const frame = tray.getBoundingClientRect()
    tray.scrollLeft += box.left + box.width / 2 - (frame.left + frame.width / 2)
  }
  fadeEdges(tray)
  return tray.scrollLeft
}
