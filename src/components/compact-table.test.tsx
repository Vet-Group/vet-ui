// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { CompactTable, type CompactColumn } from './compact-table'

afterEach(cleanup)

interface Line {
  name: string
  count: number
}
const LINES: Line[] = [
  { name: 'Mẫu A', count: 2 },
  { name: 'Mẫu B', count: 3 },
]
const COLUMNS: CompactColumn<Line>[] = [
  { key: 'name', head: 'Tên', cell: (line) => line.name, total: 'Tổng' },
  { key: 'count', head: 'Số', cell: (line) => line.count, numeric: true, total: 5 },
]

it('ends with the total row, and has none when no column gives a total', () => {
  const { rerender } = render(<CompactTable label="Bảng mẫu" columns={COLUMNS} rows={LINES} rowKey={(line) => line.name} />)
  const rows = () => within(screen.getByRole('table', { name: 'Bảng mẫu' })).getAllByRole('row')
  expect(rows().map((row) => row.textContent)).toEqual(['TênSố', 'Mẫu A2', 'Mẫu B3', 'Tổng5'])
  rerender(<CompactTable label="Bảng mẫu" columns={COLUMNS.map((column) => ({ ...column, total: undefined }))} rows={LINES} rowKey={(line) => line.name} />)
  expect(rows()).toHaveLength(3)
})

it('gives way to `empty` without rows', () => {
  render(<CompactTable label="Bảng mẫu" columns={COLUMNS} rows={[]} rowKey={(line) => line.name} empty={<p>Chưa có gì</p>} />)
  expect(screen.queryByRole('table')).toBeNull()
  expect(screen.getByText('Chưa có gì')).toBeTruthy()
})
