// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { frameTable } from './table-frame'
import { clearColumnBars } from './table-columns'

const HEADS = ['Mã', 'Người tạo', 'Ghi chú', 'Số lượng', 'Trạng thái', '']
const WIDTH = 100
let room = 600

/** Every column is 100px wide; the table is as wide as those that show. */
function draw(cells = ['A-1', 'An', '—', '3', 'Đang làm', '<button>Mở</button>']) {
  document.body.innerHTML = `<div id="main"><section style="overflow-x:hidden"><div id="box" style="overflow-x:auto"><table aria-label="Lô"><thead><tr>${HEADS.map((head) => `<th>${head}</th>`).join('')}</tr></thead><tbody><tr>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr></tbody></table></div><nav>Lật trang</nav></section></div>`
  const shown = () => heads().filter((head) => !head.hasAttribute('data-col-off')).length * WIDTH
  Object.defineProperty(table(), 'scrollWidth', { get: shown, configurable: true })
  Object.defineProperty(box().parentElement, 'clientWidth', { get: () => room, configurable: true })
  Object.defineProperty(box(), 'clientWidth', { get: () => room, configurable: true })
  for (const head of heads()) Object.defineProperty(head, 'offsetWidth', { get: () => WIDTH, configurable: true })
}
const box = () => document.getElementById('box') as HTMLElement
const table = () => document.querySelector('table') as HTMLTableElement
const heads = () => [...(table().tHead?.rows[0]?.cells ?? [])]
const gone = () => heads().filter((head) => head.hasAttribute('data-col-off')).map((head) => head.textContent)
const bar = () => document.querySelector('[data-col-bar]')

beforeEach(() => {
  window.localStorage.clear()
  room = 600
  draw()
})

describe('fitColumns', () => {
  it('leaves a table that fits alone', () => {
    frameTable(table(), false)
    expect(gone()).toEqual([])
    expect(bar()).toBeNull()
  })

  it('puts away the empty column, then what only adds, then the rest, and the state last', () => {
    for (const [width, names] of [[500, ['Ghi chú']], [400, ['Người tạo', 'Ghi chú']], [300, ['Người tạo', 'Ghi chú', 'Số lượng']], [200, ['Người tạo', 'Ghi chú', 'Số lượng', 'Trạng thái']]] as const) {
      room = width
      frameTable(table(), false)
      expect(gone()).toEqual(names)
      expect(table().tBodies[0]?.rows[0]?.querySelectorAll('[data-col-off]')).toHaveLength(names.length)
      expect(box().hasAttribute('data-fit')).toBe(true)
    }
  })

  it('never hides the column that names the row, nor one with a button: the table then scrolls inside its box', () => {
    room = 100
    frameTable(table(), false)
    expect(gone()).toEqual(['Người tạo', 'Ghi chú', 'Số lượng', 'Trạng thái'])
    expect(box().hasAttribute('data-wide')).toBe(true)
  })

  it('says how many columns show, and writes that line once', () => {
    room = 400
    frameTable(table(), false)
    const line = bar()
    expect(line?.previousElementSibling).toBe(box())
    expect(line?.querySelector('span')?.textContent).toBe('Đang hiện 4 trong 6 cột')
    frameTable(table(), false)
    expect(bar()).toBe(line)
    room = 600
    frameTable(table(), false)
    expect(bar()).toBeNull()
  })

  it('keeps what the person chose, and goes back to the width', () => {
    room = 400
    frameTable(table(), false)
    const tick = (name: string) => [...document.querySelectorAll<HTMLInputElement>('[data-col-bar] input')].find((input) => input.dataset.col === name)?.click()
    tick('Người tạo')
    expect(gone()).toEqual(['Ghi chú'])
    room = 900
    frameTable(table(), false)
    expect(gone()).toEqual(['Ghi chú'])
    expect(document.querySelectorAll('[data-col-bar]')).toHaveLength(1)
    ;[...document.querySelectorAll<HTMLButtonElement>('[data-col-bar] [popover] button')].at(-1)?.click()
    expect(gone()).toEqual([])
    expect(bar()).toBeNull()
  })

  it('shows every column on a phone, and takes the line of a table that is gone away', () => {
    room = 300
    frameTable(table(), false)
    frameTable(table(), true)
    expect(gone()).toEqual([])
    clearColumnBars()
    expect(bar()).toBeNull()
    frameTable(table(), false)
    expect(bar()).not.toBeNull()
    box().remove()
    clearColumnBars()
    expect(bar()).toBeNull()
  })

  it('lets a column of buttons go when its heading says so', () => {
    draw(['A-1', 'An', 'x', '3', 'Đang làm', '<button>Mở</button>'])
    const last = heads()[5] as HTMLElement
    last.textContent = '17/12/2026'
    last.dataset.col = 'aside'
    room = 500
    frameTable(table(), false)
    expect(gone()).toEqual(['17/12/2026'])
  })

  it('keeps the columns under a joined cell', () => {
    draw(['A-1', 'An', '—', '3', 'Đang làm', ''])
    table().tBodies[0]?.insertAdjacentHTML('beforeend', '<tr><td colspan="4">Cộng</td><td>3</td><td></td></tr>')
    room = 200
    frameTable(table(), false)
    expect(gone()).toEqual(['Trạng thái'])
  })
})
