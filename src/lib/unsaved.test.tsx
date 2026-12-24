// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useUnsavedWarning } from './unsaved'

function Form({ dirty }: { dirty: boolean }) {
  useUnsavedWarning(dirty)
  return <a href="/workspace/fulfillment/orders">Đơn hàng</a>
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('useUnsavedWarning (TN-09.4)', () => {
  it('asks before a link leaves an unsaved form, and stays when the person says no', () => {
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<Form dirty />)
    // fireEvent answers false when the default action was stopped.
    expect(fireEvent.click(screen.getByRole('link'))).toBe(false)
    expect(ask).toHaveBeenCalledOnce()
    expect(fireEvent(window, new Event('beforeunload', { cancelable: true }))).toBe(false)
  })

  it('asks nothing when nothing changed', () => {
    const ask = vi.spyOn(window, 'confirm')
    render(<Form dirty={false} />)
    fireEvent.click(screen.getByRole('link'))
    expect(ask).not.toHaveBeenCalled()
  })
})
