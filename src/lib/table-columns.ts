/**
 * The columns of a table that has no room for all of them (no table scrolls sideways). `table-frame.ts`
 * calls it on a table still wider than its box once its cells sit closer and wrap: the columns with nothing in them go
 * first, then those that only add to the row (ASIDE), then the others, and last those a person works by (KEY), each from
 * the right, until it fits. A heading may say which it is itself, `data-col="aside"` or `data-col="key"`; its column may then
 * go even with buttons in its cells (the days of a table by day, whose numbers open their rows). Under the table a line says "Đang hiện 6 trong 9 cột" with "Chọn cột".
 *
 * Never hidden: the first named column, a column whose cells hold a button or a field, the one the table is sorted by, and
 * one under a joined cell. What a person chooses is kept in this browser.
 * Like the frame it writes only marks (`data-col-off`) and that line; the look of both is in styles/theme.css.
 */

const OFF = 'data-col-off'
const CONTROL = 'button, input, select, textarea, [role="checkbox"], [role="switch"], [role="combobox"]'
const BLANK = /^(trống|—|–|-|chưa có)?$/i
/** Headings of V5.1 that say what to do now, or what is wrong: their columns go last. */
const KEY = /^(sku|trạng thái|tình trạng|việc tiếp|việc cần làm|đề xuất|hạn|quá hạn|trễ|vướng|lý do|đang thiếu|thiếu|tổng|số dư)/i
/** Headings of what only adds to a row and is read on its own page as well: their columns go first. */
const ASIDE = /^(người tạo|người làm|mã phiếu ngoài|ảnh$|nhà cung cấp|giá trị|doanh thu|đơn giá|đặt lúc|gửi lúc|ngày tạo|tạo lúc|đơn cũ nhất|đã mở|đọc catalog)/i
const STORE = 'vet.table.columns:'

interface Column {
  at: number
  name: string
  /** 0 goes first, 2 last. */
  rank: number
}

const bars = new WeakMap<HTMLElement, HTMLElement>()
const wordsOf = (cell: Element): string => (cell.textContent ?? '').replace(/\s+/g, ' ').trim()

const nameOf = (head: HTMLElement): string => head.dataset.label ?? wordsOf(head)

function rankOf(head: HTMLElement): number {
  const said = head.dataset.col
  if (said) return said === 'key' ? 2 : said === 'aside' ? 0 : 1
  const name = nameOf(head)
  return KEY.test(name) ? 2 : ASIDE.test(name) ? 0 : 1
}

function readChoice(key: string): string[] | null {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? 'null')
    return Array.isArray(value) && value.every((name) => typeof name === 'string') ? value : null
  } catch {
    return null
  }
}

function writeChoice(key: string, names: string[] | null): void {
  try {
    if (names) window.localStorage.setItem(key, JSON.stringify(names))
    else window.localStorage.removeItem(key)
  } catch {
    // Storage refused: the choice holds until the table is measured again.
  }
}

/** Every row under the head with the column each of its cells starts at. */
function cellsOf(table: HTMLTableElement): { cell: HTMLTableCellElement; at: number }[] {
  return [...table.tBodies, ...(table.tFoot ? [table.tFoot] : [])].flatMap((part) =>
    [...part.rows].flatMap((row) => {
      let at = 0
      return [...row.cells].map((cell) => {
        const start = at
        at += cell.colSpan
        return { cell, at: start }
      })
    }),
  )
}

/** The columns that may go, or none for a table whose head has more than one row or joined cells (a matrix). */
function freeColumns(table: HTMLTableElement): Column[] {
  const head = table.tHead?.rows
  const heads = [...(head?.[0]?.cells ?? [])]
  if (head?.length !== 1 || heads.length < 3 || heads.some((cell) => cell.colSpan > 1)) return []
  const stays = new Set<number>([heads.findIndex((cell) => wordsOf(cell) !== '')])
  heads.forEach((cell, at) => {
    const sorted = cell.getAttribute('aria-sort')
    if (!wordsOf(cell) || (sorted && sorted !== 'none')) stays.add(at)
  })
  for (const { cell, at } of cellsOf(table)) {
    if (cell.rowSpan > 1) return []
    if (cell.colSpan > 1) {
      if (cell.colSpan < heads.length) for (let over = at; over < at + cell.colSpan; over++) stays.add(over)
    } else if (!stays.has(at) && !heads[at]?.dataset.col && cell.querySelector(CONTROL)) stays.add(at)
  }
  return heads.flatMap((cell, at) => (stays.has(at) ? [] : [{ at, name: nameOf(cell), rank: rankOf(cell) }]))
}

function setOff(table: HTMLTableElement, off: ReadonlySet<number>): void {
  const mark = (element: Element, hidden: boolean) => {
    if (element.hasAttribute(OFF) !== hidden) element.toggleAttribute(OFF, hidden)
  }
  const heads = [...(table.tHead?.rows[0]?.cells ?? [])]
  heads.forEach((cell, at) => mark(cell, off.has(at)))
  for (const { cell, at } of cellsOf(table)) mark(cell, cell.colSpan === 1 && off.has(at))
  const cols = table.querySelectorAll(':scope > colgroup > col')
  if (cols.length === heads.length) cols.forEach((col, at) => mark(col, off.has(at)))
}

/** Takes the line under a box away, if it has one. */
export function dropBar(box: HTMLElement): void {
  bars.get(box)?.remove()
  bars.delete(box)
}

/** "Đang hiện 6 trong 9 cột" and the list to choose from, right after the box of the table. */
function showBar(box: HTMLElement, all: number, free: Column[], off: ReadonlySet<number>, key: string, chosen: boolean, again: () => void): void {
  const state = JSON.stringify([all, free, [...off].sort((a, b) => a - b), chosen, key])
  let bar = bars.get(box)
  // Writing nodes calls the frame again, so a line that already says this is left as it is.
  if (bar && bar.dataset.colBar === state && bar.previousElementSibling === box) return
  const open = bar?.querySelector('[popover]')?.matches(':popover-open') ?? false
  const focused = bar?.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.col : undefined
  bar?.remove()

  bar = document.createElement('div')
  bar.dataset.colBar = state
  const words = document.createElement('span')
  words.textContent = `Đang hiện ${all - off.size} trong ${all} cột`
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = 'Chọn cột'
  const list = document.createElement('div')
  list.setAttribute('popover', 'auto')
  list.setAttribute('role', 'group')
  list.setAttribute('aria-label', 'Chọn cột')
  button.popoverTargetElement = list
  for (const { at, name } of free) {
    const label = document.createElement('label')
    const check = document.createElement('input')
    check.type = 'checkbox'
    check.checked = !off.has(at)
    check.dataset.col = name
    check.addEventListener('change', () => {
      writeChoice(key, free.filter((column) => (column.at === at ? !check.checked : off.has(column.at))).map((column) => column.name))
      again()
    })
    label.append(check, name)
    list.append(label)
  }
  if (chosen) {
    const auto = document.createElement('button')
    auto.type = 'button'
    auto.textContent = 'Tự chọn theo bề rộng'
    auto.dataset.col = ''
    auto.addEventListener('click', () => {
      writeChoice(key, null)
      again()
    })
    list.append(auto)
  }
  const place = () => {
    const from = button.getBoundingClientRect()
    const size = list.getBoundingClientRect()
    const below = from.bottom + 6
    list.style.left = `${Math.max(16, Math.min(from.right - size.width, window.innerWidth - size.width - 16))}px`
    list.style.top = `${below + size.height > window.innerHeight - 16 ? Math.max(16, from.top - size.height - 6) : below}px`
  }
  list.addEventListener('toggle', () => {
    if (list.matches(':popover-open')) place()
  })
  bar.append(words, button, list)
  box.after(bar)
  bars.set(box, bar)
  if (open) {
    list.showPopover()
    place()
    const same = [...list.querySelectorAll<HTMLElement>('[data-col]')].find((item) => item.dataset.col === focused)
    ;(same ?? list.querySelector<HTMLElement>('input'))?.focus()
  }
}

/** Shows every column again, for a table about to be measured. */
export function showColumns(table: HTMLTableElement): void {
  if (table.hasAttribute('data-cols')) {
    setOff(table, new Set())
    table.removeAttribute('data-cols')
  }
}

/** Takes away the line of a table that is gone, or that shows all its columns. */
export function clearColumnBars(): void {
  for (const bar of document.querySelectorAll<HTMLElement>('[data-col-bar]')) {
    const box = bar.previousElementSibling
    if (box instanceof HTMLElement && bars.get(box) === bar && box.querySelector('table[data-cols]')) continue
    if (box instanceof HTMLElement && bars.get(box) === bar) bars.delete(box)
    bar.remove()
  }
}

/** Whether the person chose the columns of this table, so they hold at any width. */
export function hasChoice(table: HTMLTableElement): boolean {
  return readChoice(keyOf(table)) !== null
}

const keyOf = (table: HTMLTableElement): string =>
  STORE + (table.getAttribute('aria-label') || '') + ':' + [...(table.tHead?.rows[0]?.cells ?? [])].map(nameOf).join('|')

/** Hides columns of `table` until `over()` is false, or those the person chose to hide. */
export function fitColumns(table: HTMLTableElement, box: HTMLElement, over: () => boolean, again: () => void): void {
  const free = freeColumns(table)
  if (!free.length) return dropBar(box)
  const key = keyOf(table)
  const choice = readChoice(key)
  const off = new Set<number>()
  if (choice) for (const { at, name } of free) if (choice.includes(name)) off.add(at)
  if (!choice) {
    const heads = [...(table.tHead?.rows[0]?.cells ?? [])]
    const widths = heads.map((cell) => cell.offsetWidth)
    const filled = new Set(cellsOf(table).flatMap(({ cell, at }) => (cell.colSpan === 1 && !BLANK.test(wordsOf(cell)) ? [at] : [])))
    const turn = ({ at, rank }: Column) => (filled.has(at) ? rank : -1)
    const order = [...free].sort((a, b) => turn(a) - turn(b) || b.at - a.at)
    // The widths say how many go at once; measured again after, since the others then take the room.
    let extra = table.scrollWidth - box.clientWidth
    for (const { at } of order) {
      if (extra <= 1) {
        setOff(table, off)
        if (!over()) break
        extra = table.scrollWidth - box.clientWidth
      }
      off.add(at)
      extra -= widths[at] ?? 0
    }
  }
  setOff(table, off)
  if (!off.size && !choice) return dropBar(box)
  table.setAttribute('data-cols', '')
  showBar(box, table.tHead?.rows[0]?.cells.length ?? 0, free, off, key, choice !== null, again)
}
