// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { columnLabels, frameTable } from './table-frame'

const TABLE = `<div id="main"><section style="overflow-x:hidden"><div id="box" style="overflow-x:auto"><table>
  <thead><tr><th><input type="checkbox"></th><th>Mã</th><th>Số lượng</th></tr></thead>
  <tbody><tr><td></td><td>A-1</td><td>3</td></tr><tr><td colspan="3">Ghi chú</td></tr></tbody></table></div></section></div>`

const table = () => document.querySelector('table') as HTMLTableElement
const width = (element: Element, name: 'scrollWidth' | 'clientWidth', value: number) =>
  Object.defineProperty(element, name, { value, configurable: true })

beforeEach(() => {
  document.body.innerHTML = TABLE
  vi.restoreAllMocks()
})

describe('frameTable', () => {
  it('frees the head of a table that fits its box, and keeps a wider one inside its box', () => {
    const box = document.getElementById('box') as HTMLElement
    frameTable(table(), false)
    expect(box.hasAttribute('data-fit')).toBe(true)
    expect(box.closest('section')?.hasAttribute('data-fit')).toBe(true)

    width(table(), 'scrollWidth', 900)
    width(box, 'clientWidth', 500)
    frameTable(table(), false)
    expect(box.hasAttribute('data-wide')).toBe(true)
    expect(box.hasAttribute('data-fit')).toBe(false)
  })

  it('brings the cells of a wide table closer, and frees it when that is enough', () => {
    const box = document.getElementById('box') as HTMLElement
    width(box.closest('section') as HTMLElement, 'clientWidth', 900)
    width(box, 'clientWidth', 500)
    Object.defineProperty(table(), 'scrollWidth', { get: () => (table().hasAttribute('data-tight') ? 480 : 560), configurable: true })
    frameTable(table(), false)
    expect(table().hasAttribute('data-tight')).toBe(true)
    expect(box.hasAttribute('data-fit')).toBe(true)
    width(box, 'clientWidth', 700)
    frameTable(table(), false)
    expect(table().hasAttribute('data-tight')).toBe(false)
  })

  it('makes each row a card on a phone, its cells named by their column', () => {
    frameTable(table(), true)
    const [pick, title, quantity] = [...(table().tBodies[0]?.rows[0]?.cells ?? [])]
    expect(table().hasAttribute('data-cards')).toBe(true)
    expect(pick?.dataset.card).toBe('pick')
    expect(title?.dataset.card).toBe('title')
    expect(quantity?.dataset.label).toBe('Số lượng')
    expect(table().tBodies[0]?.rows[1]?.cells[0]?.dataset.card).toBe('whole')

    frameTable(table(), false)
    expect(table().hasAttribute('data-cards')).toBe(false)
  })

  it('keeps the rows and columns of a matrix, and of a table that asks to', () => {
    table().tBodies[0]?.rows[0]?.cells[1]?.setAttribute('rowspan', '2')
    frameTable(table(), true)
    expect(table().hasAttribute('data-cards')).toBe(false)

    document.body.innerHTML = TABLE.replace('<table>', '<table data-keep-table>')
    frameTable(table(), true)
    expect(table().hasAttribute('data-cards')).toBe(false)
  })

  it('names no column of a head with two rows', () => {
    document.querySelector('thead')?.insertAdjacentHTML('beforeend', '<tr><th>x</th></tr>')
    expect(columnLabels(table())).toBeNull()
  })
})
