// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SUCCESS_MS, SuccessToast } from './success-toast'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('SuccessToast', () => {
  it('says it is done and goes away after four seconds', () => {
    const close = vi.fn()
    render(<SuccessToast text="Đã lưu" onClose={close} />)
    expect(screen.getByRole('status').textContent).toContain('Đã lưu')
    act(() => void vi.advanceTimersByTime(SUCCESS_MS - 1))
    expect(close).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(1))
    expect(close).toHaveBeenCalledOnce()
  })

  it('keeps a long message until the person closes it', () => {
    const close = vi.fn()
    render(<SuccessToast text={'Đã ghi. '.repeat(20)} onClose={close} />)
    act(() => void vi.advanceTimersByTime(60_000))
    expect(close).not.toHaveBeenCalled()
  })
})
