// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { UiError } from '../lib/errors'
import { LOGIN_URL } from '../lib/session'
import { ErrorNotice } from './error-notice'

afterEach(cleanup)

const failure = (kind: UiError['kind'], status: number): UiError => ({ kind, status, title: 'Tiêu đề', detail: null })

describe('ErrorNotice', () => {
  it('offers signing in again when the session ended', () => {
    render(<ErrorNotice error={failure('session', 403)} />)
    expect(screen.getByRole('link', { name: 'Đăng nhập lại' }).getAttribute('href')).toBe(LOGIN_URL)
    expect(screen.getByText('Đăng nhập lại rồi làm lại thao tác; chưa có gì được ghi.')).toBeTruthy()
  })

  it('offers no sign-in for a real refusal', () => {
    render(<ErrorNotice error={failure('permission', 403)} />)
    expect(screen.queryByRole('link', { name: 'Đăng nhập lại' })).toBeNull()
    expect(screen.getByText(/Sửa rồi bấm lại/)).toBeTruthy()
  })

  it.each([['offline', 0], ['server', 502], ['server', 503], ['server', 504]] as const)('does not say that nothing was written after a write with no answer (%s %i)', (kind, status) => {
    render(<ErrorNotice error={{ ...failure(kind, status), sent: true }} />)
    expect(screen.getByRole('alert').textContent).toBe('Tiêu đềChưa nhận được trả lời của máy chủ.Chưa rõ thao tác đã được ghi hay chưa. Kiểm tra lại trong danh sách trước khi bấm lại.')
  })

  it.each([
    ['a write refused offline, before it was sent', { ...failure('offline', 0), sent: false }],
    ['a write the server refused', { ...failure('server', 417), sent: true }],
    ['a read', failure('server', 502)],
  ])('still says that nothing was written after %s', (_, error) => {
    render(<ErrorNotice error={error} />)
    expect(screen.getByText(/^Chưa có gì được ghi/)).toBeTruthy()
  })

  it('keeps saying that a part was written when the screen knows it', () => {
    render(<ErrorNotice written error={{ ...failure('server', 504), sent: true }} />)
    expect(screen.getByText(/^Một phần đã được ghi/)).toBeTruthy()
  })
})

describe('ErrorNotice for a read that can be asked again', () => {
  it('has Thử lại and says to press it', () => {
    const retry = vi.fn()
    render(<ErrorNotice error={failure('server', 500)} onRetry={retry} />)
    screen.getByRole('button', { name: 'Thử lại' }).click()
    expect(retry).toHaveBeenCalled()
    expect(screen.getByText(/Bấm Thử lại/)).toBeTruthy()
  })
})
