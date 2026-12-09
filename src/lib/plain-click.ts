import type { MouseEvent } from 'react'

/**
 * The handler of a link that also does something in the page: a plain click runs `action` instead of following the
 * link; Ctrl, Cmd, Shift or Alt with the click (the middle button never reaches `click`) is left to the browser, which
 * opens the link's address in a new tab or window.
 */
export const onPlainClick = (action: () => void) => (event: MouseEvent) => {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  action()
}
