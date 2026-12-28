import { isGlass, lookRules } from './colours'
import { useEffect } from 'react'
import { MOBILE_QUERY } from './media-query'
import { clearColumnBars, dropBar, fitColumns, hasChoice, showColumns } from './table-columns'

/**
 * One frame for every table of the Workspace, the shared `DataTable` and the ones a screen writes itself (V5.1 GD-06,
 * TN-15.3). It reads the page and writes only `data-*` marks and roles; the look of each mark is in styles/theme.css:
 *
 *   data-fit    on a box around a table that has nothing to scroll sideways: it stops being a scroll container, so the
 *               head of the table stays under the top bar while the page scrolls
 *   data-wide   on the box of a table wider than it: it scrolls inside itself, under a head and a first column that stay
 *   data-tight  on a table wider than its box: its cells sit closer and its headings wrap, which is often enough to fit
 *   data-wrap   on a table still wider than its box then: the words of its cells wrap too
 *   data-cols   on a table with columns put away because it was still wider (table-columns.ts)
 *   data-cards  on a table on a phone: each row is a card, its cells named by `data-label`, the words of their column
 *
 * A table keeps its rows and columns on a phone when it says `data-keep-table`, or when its cells span rows or its columns
 * have no names (a matrix): it then scrolls inside its own box.
 */

const SCROLLS = /auto|scroll|hidden/

const spanOf = (cell: Element, name: 'colspan' | 'rowspan'): number => Number(cell.getAttribute(name) ?? 1) || 1

/** The words over each column of a table with a one-row head; null when a column cannot be named by one cell. */
export function columnLabels(table: HTMLTableElement): string[] | null {
  const heads = table.tHead?.rows
  if (!heads || heads.length !== 1) return null
  const cells = [...(heads[0]?.cells ?? [])]
  if (cells.length < 2 || cells.some((cell) => spanOf(cell, 'colspan') > 1)) return null
  return cells.map((cell) => (cell.dataset.label ?? cell.textContent ?? '').replace(/\s+/g, ' ').trim())
}

function setMark(element: HTMLElement, name: string, value: string | null) {
  if (value === null) {
    if (element.hasAttribute(name)) element.removeAttribute(name)
  } else if (element.getAttribute(name) !== value) element.setAttribute(name, value)
}

function asCards(table: HTMLTableElement, phone: boolean): boolean {
  const bodies = [...table.tBodies]
  const labels = phone && !table.closest('[data-keep-table]') ? columnLabels(table) : null
  const spans = labels !== null && bodies.some((body) => [...body.rows].some((row) => [...row.cells].some((cell) => spanOf(cell, 'rowspan') > 1)))
  const cards = labels !== null && !spans
  setMark(table, 'data-cards', cards ? '' : null)
  if (!cards || !labels) return false
  // The column that names the row: the first with a heading (the one before it holds the checkbox).
  const first = Math.max(0, labels.findIndex(Boolean))
  for (const body of bodies) {
    for (const row of body.rows) {
      let at = 0
      for (const cell of row.cells) {
        const whole = spanOf(cell, 'colspan') > 1
        setMark(cell, 'data-label', whole ? null : labels[at] || null)
        setMark(cell, 'data-card', whole ? 'whole' : at === first ? 'title' : at < first ? 'pick' : null)
        at += spanOf(cell, 'colspan')
      }
    }
  }
  // `display: grid` takes the table roles away; saying them keeps the rows and cells for a screen reader.
  setMark(table, 'role', 'table')
  return true
}

const DASH = /^(—|–|-)$/

/** `data-empty` on a cell with nothing in it, `data-side` on a side action of a row or a card (the look "glass"). */
export function markCells(page: ParentNode): void {
  const { sideAction, emptyCell } = lookRules()
  for (const cell of page.querySelectorAll<HTMLElement>('td')) {
    const words = (cell.textContent ?? '').trim()
    const empty = !cell.querySelector('a, button, input, select, img, .rounded-sm') && (DASH.test(words) || emptyCell?.test(words) === true)
    setMark(cell, 'data-empty', empty ? '' : null)
  }
  for (const action of page.querySelectorAll<HTMLElement>(':is(td, [data-row]) :is(button, a.rounded-control)')) {
    const words = (action.textContent ?? '').trim()
    // Words the app calls a side action, or a "more" button that is only its three dots; never the filled next step.
    const side = !action.classList.contains('bg-accent') && (words && words !== '⋯' ? sideAction?.test(words) === true : words === '⋯' || action.querySelector('svg.lucide-ellipsis, svg.lucide-ellipsis-vertical') !== null)
    setMark(action, 'data-side', side ? '' : null)
  }
}

/** Marks one table and the boxes around it, up to the page or the dialog that holds it. */
export function frameTable(table: HTMLTableElement, phone: boolean): void {
  showColumns(table)
  const cards = asCards(table, phone)
  setMark(table, 'data-tight', null)
  setMark(table, 'data-wrap', null)
  if (table.parentElement?.closest('table')) return
  // The first box around the table: the choice of columns and the line under the table are about that one.
  let fitted: HTMLElement | null = null
  for (let box = table.parentElement; box && box.id !== 'main' && box.getAttribute('role') !== 'dialog'; box = box.parentElement) {
    const marked = box.hasAttribute('data-fit') || box.hasAttribute('data-wide')
    if (!marked && !SCROLLS.test(getComputedStyle(box).overflowX)) continue
    const over = () => !cards && table.scrollWidth > box.clientWidth + 1
    // A table whose widths are set in pixels on itself (the design grid) sizes its own columns.
    if (!table.style.width) {
      if (over()) setMark(table, 'data-tight', '')
      if (!phone) {
        if (over()) setMark(table, 'data-wrap', '')
        if (over() || (!fitted && hasChoice(table))) {
          if (fitted) dropBar(fitted)
          fitColumns(table, box, over, () => frameTable(table, phone))
        } else if (box !== fitted) dropBar(box)
        fitted ??= box
      }
    }
    // A box with a height of its own already scrolls its table under its head.
    const limit = getComputedStyle(box).maxHeight
    if ((!marked && limit && limit !== 'none') || box.style.maxHeight || box.dataset.keepScroll !== undefined) {
      setMark(box, 'data-keep-scroll', '')
      setMark(box, 'data-wide', '')
      return
    }
    const wide = over()
    setMark(box, 'data-fit', wide ? null : '')
    setMark(box, 'data-wide', wide ? '' : null)
    if (wide) return
  }
}

/** The chosen tab or chip of a bar that scrolls sideways, brought into the bar once: when it opens and when it changes. */
const CHOSEN = '[role="tab"][aria-selected="true"], a[aria-current="page"], button[aria-pressed="true"]'
const shown = new WeakSet<Element>()

export function revealChosen(root: ParentNode): void {
  for (const chosen of root.querySelectorAll<HTMLElement>(CHOSEN)) {
    if (shown.has(chosen)) continue
    shown.add(chosen)
    const bar = chosen.parentElement
    if (!bar || bar.scrollWidth <= bar.clientWidth + 1 || !/auto|scroll/.test(getComputedStyle(bar).overflowX)) continue
    const at = chosen.getBoundingClientRect()
    const box = bar.getBoundingClientRect()
    if (at.left < box.left || at.right > box.right) bar.scrollLeft += at.left - box.left - (box.width - at.width) / 2
  }
}

/** Keeps the marks of every table true while the page changes. The shell calls it once. */
export function useTableFrame(): void {
  useEffect(() => {
    const query = window.matchMedia(MOBILE_QUERY)
    let waiting = 0
    const run = () => {
      waiting = 0
      for (const table of document.querySelectorAll<HTMLTableElement>('#main table, [role="dialog"] table')) frameTable(table, query.matches)
      if (isGlass()) for (const page of document.querySelectorAll('#main, [role="dialog"]')) markCells(page)
      clearColumnBars()
      const main = document.getElementById('main')
      if (main) revealChosen(main)
    }
    const soon = () => {
      if (!waiting) waiting = window.requestAnimationFrame(run)
    }
    soon()
    // Only nodes: the marks themselves are attributes, so writing them never calls this again.
    const nodes = new MutationObserver(soon)
    nodes.observe(document.body, { childList: true, characterData: isGlass(), subtree: true })
    window.addEventListener('resize', soon)
    query.addEventListener('change', soon)
    return () => {
      if (waiting) window.cancelAnimationFrame(waiting)
      nodes.disconnect()
      window.removeEventListener('resize', soon)
      query.removeEventListener('change', soon)
    }
  }, [])
}
