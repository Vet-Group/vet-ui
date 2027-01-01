// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ColumnDef } from '@tanstack/react-table'
import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { DataTable } from './data-table'

interface Item {
  name: string
  title: string
}

const drawn = vi.fn<(name: string) => void>()
const columns: ColumnDef<Item>[] = [
  {
    id: 'title',
    header: 'Tên',
    cell: ({ row }) => {
      drawn(row.id)
      return row.original.title
    },
  },
]
const items: Item[] = ['A', 'B', 'C', 'D'].map((name) => ({ name, title: `Dòng ${name}` }))
const nameOf = (item: Item) => item.name
const nothing = () => {}

function List({ rows = items, shown = columns, openRow = null, onOpenRow }: { rows?: Item[]; shown?: ColumnDef<Item>[]; openRow?: string | null; onOpenRow?: (name: string) => void }) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  return (
    <MemoryRouter>
      <output>{[...selected].join(',')}</output>
      <DataTable<Item> label="Món" columns={[...shown]} rows={[...rows]} total={rows.length} page={1} pageSize={25} onPageChange={nothing} getRowId={nameOf} density="comfortable"
        selected={selected} onSelectedChange={setSelected} openRow={openRow} onOpenRow={onOpenRow} openOnRowClick />
    </MemoryRouter>
  )
}

const names = () => drawn.mock.calls.map(([name]) => name)

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: nothing, removeEventListener: nothing }))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  drawn.mockClear()
})

it('draws only the row that was ticked', () => {
  render(<List />)
  drawn.mockClear()
  fireEvent.click(screen.getByRole('checkbox', { name: 'Chọn B' }))
  expect(names()).toEqual(['B'])
  expect(screen.getByRole('status').textContent).toBe('B')
})

it('adds a tick to the ones before it, also from a row not drawn since, and a run with Shift', () => {
  render(<List />)
  fireEvent.click(screen.getByRole('checkbox', { name: 'Chọn A' }))
  fireEvent.click(screen.getByRole('checkbox', { name: 'Chọn D' }), { shiftKey: true })
  expect(screen.getByRole('status').textContent).toBe('A,B,C,D')
  fireEvent.click(screen.getByRole('checkbox', { name: 'Chọn B' }))
  expect(screen.getByRole('status').textContent).toBe('A,C,D')
})

it('calls the handler of the last render, though the row was drawn with an earlier one', () => {
  const first = vi.fn()
  const last = vi.fn()
  const { rerender } = render(<List onOpenRow={first} />)
  rerender(<List onOpenRow={last} />)
  fireEvent.click(screen.getByRole('button', { name: 'Dòng C' }))
  expect(first).not.toHaveBeenCalled()
  expect(last).toHaveBeenCalledWith('C')
})

it('draws the row that opens and the one that closes', () => {
  const { rerender } = render(<List openRow="A" onOpenRow={nothing} />)
  drawn.mockClear()
  rerender(<List openRow="C" onOpenRow={nothing} />)
  expect(names()).toEqual(['A', 'C'])
})

it('draws new data, other columns, and every row when the screen draws again for another reason', () => {
  const { rerender } = render(<List />)
  const rows = items.map((item) => ({ ...item, title: `Mới ${item.name}` }))
  rerender(<List rows={rows} />)
  expect(screen.getByText('Mới D')).toBeTruthy()
  rerender(<List rows={rows} shown={[{ id: 'name', header: 'Mã', cell: ({ row }) => `Mã ${row.id}` }]} />)
  expect(screen.getByText('Mã D')).toBeTruthy()
  rerender(<List rows={rows} />)
  drawn.mockClear()
  rerender(<List rows={rows} />)
  expect(names()).toEqual(['A', 'B', 'C', 'D'])
})

it('still draws every row for another reason after a tick', () => {
  const { rerender } = render(<List />)
  fireEvent.click(screen.getByRole('checkbox', { name: 'Chọn B' }))
  drawn.mockClear()
  rerender(<List />)
  expect(names()).toEqual(['A', 'B', 'C', 'D'])
})
