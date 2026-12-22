// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockViewport, query } from '../test-support/screen-support'
import { DEFAULT_PAGE_SIZE, DataTable } from './data-table/data-table'
import { FilterTags } from './filter-tags'
import { QueryState } from './query-state'
import { Button } from './ui/button'
import { Field, Input } from './ui/field'

afterEach(cleanup)

const failed = (kind: 'permission' | 'server', status: number) => query<string>(null, { error: { kind, status, title: 'Lỗi', detail: null } })

describe('QueryState', () => {
  it('offers no retry on a 403 and says what is missing and who to ask', () => {
    render(<QueryState query={failed('permission', 403)} access="Kế toán">{() => null}</QueryState>)
    expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull()
    expect(screen.getByRole('alert').textContent).toMatch(/thiếu quyền: Kế toán.*người quản trị/)
  })

  it('keeps the retry on a server error', () => {
    render(<QueryState query={failed('server', 500)}>{() => null}</QueryState>)
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeTruthy()
    const alert = screen.getByRole('alert')
    expect(alert.textContent).not.toContain('HTTP')
    expect(alert.querySelector('[data-http-status]')?.getAttribute('data-http-status')).toBe('500')
  })
})

describe('Button loading', () => {
  it('is disabled, busy, keeps its name and sends one click only while under way', () => {
    const onClick = vi.fn()
    const view = render(<Button onClick={onClick}>Lưu</Button>)
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }))
    view.rerender(
      <Button onClick={onClick} loading>
        Lưu
      </Button>,
    )
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Lưu' })
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(button.disabled).toBe(true)
    expect(button.getAttribute('aria-busy')).toBe('true')
  })
})

describe('Field required', () => {
  it('marks the control without changing its name', () => {
    render(
      <Field label="Tên" required>
        <Input />
      </Field>,
    )
    expect(screen.getByRole('textbox', { name: 'Tên' }).getAttribute('aria-required')).toBe('true')
  })
})

describe('filters', () => {
  it('removes one chip or all of them', () => {
    const one = vi.fn()
    const all = vi.fn()
    render(<FilterTags tags={[{ key: 'a', label: 'Quá hạn', onRemove: one }]} onClearAll={all} />)
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ lọc Quá hạn' }))
    fireEvent.click(screen.getByRole('button', { name: 'Xoá lọc' }))
    expect([one.mock.calls.length, all.mock.calls.length]).toEqual([1, 1])
  })

  it('offers to clear the filters of an empty table only when the screen can', () => {
    mockViewport(1440)
    const clear = vi.fn()
    const table = (onClearFilters?: () => void) => (
      <DataTable label="đơn" columns={[]} rows={[]} getRowId={() => 'x'} density="compact" total={0} page={1} pageSize={50} onPageChange={() => undefined} onClearFilters={onClearFilters} />
    )
    const view = render(table(), { wrapper: MemoryRouter })
    expect(screen.queryByRole('button', { name: 'Xoá lọc' })).toBeNull()
    view.rerender(table(clear))
    fireEvent.click(screen.getByRole('button', { name: 'Xoá lọc' }))
    expect(clear).toHaveBeenCalled()
  })
})

describe('pager of a table', () => {
  it('says which rows are shown and offers the page sizes only when the screen keeps the choice', () => {
    mockViewport(1440)
    const resize = vi.fn()
    const table = (total: number, page: number, onPageSizeChange?: (size: number) => void) => (
      <DataTable label="đơn" columns={[]} rows={[]} getRowId={() => 'x'} density="comfortable" total={total} page={page} pageSize={DEFAULT_PAGE_SIZE} onPageChange={() => undefined} onPageSizeChange={onPageSizeChange} />
    )
    const view = render(table(115, 5), { wrapper: MemoryRouter })
    expect(screen.getByText('101–115 trong 115 khớp bộ lọc')).toBeTruthy()
    expect(screen.queryByRole('combobox')).toBeNull()
    view.rerender(table(0, 1, resize))
    expect(screen.getByText('0 khớp bộ lọc')).toBeTruthy()
    const sizes = screen.getByRole('combobox', { name: 'Số dòng mỗi trang của đơn' })
    expect([...sizes.querySelectorAll('option')].map((option) => option.textContent)).toEqual(['10 dòng', '25 dòng', '50 dòng', '100 dòng'])
    fireEvent.change(sizes, { target: { value: '50' } })
    expect(resize).toHaveBeenCalledWith(50)
  })

  it('names a page past the last one, and shows a page size that is not in the list', () => {
    mockViewport(1440)
    const table = (page: number, pageSize: number) => (
      <DataTable label="đơn" columns={[]} rows={[]} getRowId={() => 'x'} density="comfortable" total={115} page={page} pageSize={pageSize} onPageChange={() => undefined} onPageSizeChange={() => undefined} />
    )
    const view = render(table(7, 25), { wrapper: MemoryRouter })
    expect(screen.getByText('Trang 7 không có dòng, tổng 115 khớp bộ lọc')).toBeTruthy()
    view.rerender(table(1, 200))
    const sizes = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Số dòng mỗi trang của đơn' })
    expect(sizes.value).toBe('200')
    expect([...sizes.options].map((option) => option.value)).toEqual(['10', '25', '50', '100', '200'])
  })
})
