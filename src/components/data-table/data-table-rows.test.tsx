// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ColumnDef } from '@tanstack/react-table'
import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { DataTable, type DataTableProps } from './data-table'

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

const many = (from: number, count: number): Item[] => Array.from({ length: count }, (_, at) => ({ name: `M${from + at}`, title: `Dòng ${from + at}` }))
const inPage = () => document.querySelectorAll('tbody tr').length

function Long({ rows, page = 1, loading = false, ...rest }: { rows: Item[]; page?: number; loading?: boolean } & Partial<DataTableProps<Item>>) {
  return (
    <MemoryRouter>
      <DataTable<Item> label="Món" columns={columns} rows={rows} total={500} page={page} pageSize={100} onPageChange={nothing} getRowId={nameOf} density="comfortable" loading={loading} {...rest} />
    </MemoryRouter>
  )
}

/** How many rows stood on the page when `name` was first drawn. */
function pageWhen(name: string): () => number | undefined {
  let seen: number | undefined
  drawn.mockImplementation((drawnName) => {
    if (drawnName === name) seen ??= inPage()
  })
  return () => seen
}

/** Until the rows after the first ones are drawn too. */
const whole = () => waitFor(() => expect(inPage()).toBe(100))

it('shows the first 30 rows of a new list before it draws the rest', async () => {
  const at = pageWhen('M30')
  render(<Long rows={many(0, 100)} />)
  await whole()
  expect(at()).toBe(30)
})

it('draws the first rows once: the rest coming in leaves them alone', async () => {
  render(<Long rows={many(0, 100)} />)
  await whole()
  expect(names()).toHaveLength(100)
})

it('draws the rest of a very long list too', async () => {
  render(<Long rows={many(0, 400)} />)
  await waitFor(() => expect(inPage()).toBe(400))
})

it('draws a list of 60 rows whole', () => {
  const at = pageWhen('M59')
  render(<Long rows={many(0, 60)} />)
  expect(at()).toBe(0)
})

it('starts another page with its first rows too, and a list after loading', async () => {
  const { rerender } = render(<Long rows={many(0, 100)} />)
  await whole()
  const next = pageWhen('M140')
  rerender(<Long rows={many(100, 100)} page={2} />)
  await whole()
  expect(next()).toBe(30)
  rerender(<Long rows={many(100, 100)} page={2} loading />)
  const again = pageWhen('M140')
  rerender(<Long rows={many(100, 100)} page={2} />)
  await whole()
  expect(again()).toBe(30)
})

it('never takes rows away from a list that is read again', async () => {
  const { rerender } = render(<Long rows={many(0, 100)} />)
  await whole()
  const at = pageWhen('M99')
  rerender(<Long rows={many(1, 100)} />)
  expect(at()).toBe(100)
})

it('draws a changed row alone with `steadyRows`, and every row without it', () => {
  const { rerender } = render(<Long rows={many(0, 5)} steadyRows />)
  drawn.mockClear()
  const read = many(0, 5).map((item) => (item.name === 'M3' ? { ...item, title: 'Khác' } : item))
  rerender(<Long rows={read} steadyRows />)
  expect(names()).toEqual(['M3'])
  expect(screen.getByText('Khác')).toBeTruthy()
  drawn.mockClear()
  rerender(<Long rows={read} steadyRows />)
  expect(names()).toEqual([])
  rerender(<Long rows={read} />)
  expect(names()).toHaveLength(5)
})

it('draws a row of `steadyRows` that moved, was ticked or was opened', () => {
  const pick = vi.fn()
  const rows = many(0, 4)
  const { rerender } = render(<Long rows={rows} steadyRows selected={new Set()} onSelectedChange={pick} onOpenRow={nothing} />)
  drawn.mockClear()
  rerender(<Long rows={rows} steadyRows selected={new Set(['M2'])} onSelectedChange={pick} onOpenRow={nothing} openRow="M1" />)
  expect(names().sort()).toEqual(['M1', 'M2'])
  drawn.mockClear()
  rerender(<Long rows={rows.slice(1)} steadyRows selected={new Set(['M2'])} onSelectedChange={pick} onOpenRow={nothing} openRow="M1" />)
  expect(names()).toEqual(['M1', 'M2', 'M3'])
})
