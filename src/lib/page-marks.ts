/*
 * What the page holds, said on the page itself. A style that depends on something deep inside the page (`#main:has(h1…)`)
 * makes the browser look at the whole page again after every change in it: a tick in a table of 100 rows, a letter typed in
 * a filter. The styles read these plain attributes instead:
 *
 *   #main[data-screen-hue]   the series of the screen's title (`h1[data-hue]`)
 *   #main[data-has-main]     a button of the screen is its main action (`<Button main>`): room for it at the foot of a phone
 *   html[data-board-wide]    the screen is a board that takes the room beside the usual page width
 */
let watching = false

function set(element: HTMLElement, name: string, value: string | null) {
  if (element.getAttribute(name) === value) return
  if (value === null) element.removeAttribute(name)
  else element.setAttribute(name, value)
}

function mark() {
  const main = document.getElementById('main')
  if (main) {
    set(main, 'data-screen-hue', main.querySelector('h1[data-hue]')?.getAttribute('data-hue') ?? null)
    set(main, 'data-has-main', main.querySelector('[data-main]') ? '' : null)
  }
  set(document.documentElement, 'data-board-wide', document.querySelector('.vet-board-wide') ? '' : null)
}

/** `setupLook` starts it once; an app has nothing to call. It runs after a change and before the next picture. */
export function watchPageMarks(): void {
  if (watching || typeof document === 'undefined') return
  watching = true
  mark()
  new MutationObserver(mark).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-hue', 'data-main'] })
}
