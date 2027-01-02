import { useEffect, useLayoutEffect, type RefObject } from 'react'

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

/** Keeps the chosen one of a tray that scrolls in its middle, when it opens, when the choice changes and when its width does. */
export function useTray(ref: RefObject<HTMLElement | null>, chosen: string, entries: number): void {
  useLayoutEffect(() => {
    const tray = ref.current
    const on = tray?.querySelector<HTMLElement>(CHOSEN)
    // The tray alone moves: `scrollIntoView` would move the page too.
    if (tray && on && tray.scrollWidth > tray.clientWidth) {
      const box = on.getBoundingClientRect()
      const frame = tray.getBoundingClientRect()
      tray.scrollLeft += box.left + box.width / 2 - (frame.left + frame.width / 2)
    }
    if (tray) fadeEdges(tray)
  }, [ref, chosen, entries])
  useEffect(() => {
    const tray = ref.current
    if (!tray) return
    const again = () => fadeEdges(tray)
    tray.addEventListener('scroll', again, { passive: true })
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(again)
    watch?.observe(tray)
    return () => {
      tray.removeEventListener('scroll', again)
      watch?.disconnect()
    }
  }, [ref])
}
