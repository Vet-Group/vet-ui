// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { Tray, trayItemClass } from './tray'

afterEach(cleanup)

it('is a named group of buttons with the one in view pressed', async () => {
  const show = vi.fn()
  render(<Tray label="Kiểu xem" value="list" onChange={show} options={[{ key: 'list', label: 'Danh sách' }, { key: 'report', label: 'Báo cáo' }, { key: 'pictures', label: '▦', name: 'Lưới ảnh' }]} />)
  expect(screen.getByRole('group', { name: 'Kiểu xem' }).className).toContain('vet-tray')
  expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false'])
  await userEvent.click(screen.getByRole('button', { name: 'Lưới ảnh' }))
  expect(show.mock.calls).toEqual([['pictures']])
})

it('marks a choice that is a label, which has no state of its own', () => {
  expect(trayItemClass(true).split(' ')).toContain('vet-tray-on')
  expect(trayItemClass(false).split(' ')).not.toContain('vet-tray-on')
})
