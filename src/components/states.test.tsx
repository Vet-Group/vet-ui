// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { DataTable, pageRangeText } from './data-table/data-table'
import { ErrorNotice } from './error-notice'
import { QueryState } from './query-state'
import { Button } from './ui/button'
import { mockViewport } from '../test-support/screen-support'
import type { Query } from '../lib/frappe-core'
import type { UiErrorKind } from '../lib/errors'

beforeEach(() => mockViewport(1440))
afterEach(cleanup)

const failed = (kind: UiErrorKind, status: number) =>
  ({ data: null, loading: false, offline: false, error: { kind, status, title: 'Máy chủ báo lỗi', detail: null }, reload: vi.fn() }) as unknown as Query<string>

describe('states of a screen (V5.1 TN-08, TN-10)', () => {
  it('says what right is missing and how to ask for it, without a code', () => {
    render(<QueryState query={failed('permission', 403)}>{() => null}</QueryState>)
    expect(screen.getByText('Bạn chưa có quyền xem phần này')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Gửi đề nghị' }).getAttribute('href')).toContain('/workspace/feedback?from=')
    expect(document.body.textContent).not.toContain('403')
  })

  it('never shows a bare HTTP code', () => {
    render(<QueryState query={failed('server', 500)}>{() => null}</QueryState>)
    render(<ErrorNotice error={{ kind: 'server', status: 417, title: 'Máy chủ báo lỗi', detail: 'Thiếu địa chỉ.' }} />)
    expect(document.body.textContent).not.toMatch(/HTTP|500|417/)
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeTruthy()
  })

  it('does not say nothing was done when a part was written', () => {
    render(<ErrorNotice written error={{ kind: 'server', status: 417, title: 'Chưa thực hiện được', detail: 'Dòng 3 thiếu mã.' }} />)
    expect(screen.getByText('Mới ghi được một phần')).toBeTruthy()
    expect(screen.queryByText('Chưa thực hiện được')).toBeNull()
  })

  it('locks a running button and shows it runs (GD-05.4)', async () => {
    const press = vi.fn()
    render(<Button loading onClick={press}>Gửi nhà cung cấp</Button>)
    const button = screen.getByRole('button', { name: 'Gửi nhà cung cấp' })
    expect(button.getAttribute('aria-busy')).toBe('true')
    await userEvent.click(button)
    expect(press).not.toHaveBeenCalled()
  })

  it('counts rows as "1–50 trong N" (GD-06.2)', () => {
    expect(pageRangeText(1, 50, 1234, 'đơn')).toBe('1–50 trong 1.234 đơn')
    expect(pageRangeText(25, 50, 1234)).toBe('1.201–1.234 trong 1.234')
    expect(pageRangeText(1, 50, 0)).toBe('0 trong 0')
    expect(pageRangeText(7, 25, 115, 'đơn')).toBe('Trang 7 không có dòng, tổng 115 đơn')
  })

  it('offers to clear the filters of an empty table, and 10, 25, 50 or 100 rows', async () => {
    const clear = vi.fn()
    const size = vi.fn()
    render(
      <MemoryRouter><DataTable label="Đơn hàng" columns={[]} rows={[]} total={0} page={1} pageSize={50} onPageChange={vi.fn()} getRowId={String} density="comfortable" onClearFilters={clear} onPageSizeChange={size} /></MemoryRouter>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Xoá lọc' }))
    expect(clear).toHaveBeenCalledOnce()
    await userEvent.selectOptions(screen.getByRole('combobox'), '100')
    expect(size).toHaveBeenCalledWith(100)
  })
})

describe('kept from 0.1.16', () => {
  it('keeps disabled on a link that looks like a button', () => {
    render(
      <Button asChild disabled>
        <a href="/x">Mở</a>
      </Button>,
    )
    expect(screen.getByText('Mở').hasAttribute('disabled')).toBe(true)
  })
})
