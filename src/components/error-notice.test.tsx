// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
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
})
