// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SearchBox } from './search-box'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function setup() {
  const onSearch = vi.fn()
  const view = render(<SearchBox value="" onSearch={onSearch} label="Tìm đơn" placeholder="Mã đơn" />)
  return { onSearch, view, box: screen.getByRole('searchbox', { name: 'Tìm đơn' }) }
}

describe('SearchBox', () => {
  it('searches once after the pause', () => {
    const { onSearch, box } = setup()
    fireEvent.change(box, { target: { value: 'VO-1' } })
    act(() => vi.advanceTimersByTime(349))
    expect(onSearch).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1))
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('VO-1')
  })

  it('does not search after the screen closed', () => {
    const { onSearch, box, view } = setup()
    fireEvent.change(box, { target: { value: 'VO-1' } })
    act(() => vi.advanceTimersByTime(200))
    view.unmount()
    vi.advanceTimersByTime(500)
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('searches at once on Enter and not again after the pause', () => {
    const { onSearch, box } = setup()
    fireEvent.change(box, { target: { value: 'VO-2' } })
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('VO-2')
    act(() => vi.advanceTimersByTime(500))
    expect(onSearch).toHaveBeenCalledTimes(1)
  })

  it('does not search on the Enter that confirms an IME composition', () => {
    const { onSearch, box } = setup()
    fireEvent.change(box, { target: { value: 'Đồng' } })
    fireEvent.keyDown(box, { key: 'Enter', isComposing: true })
    fireEvent.keyDown(box, { key: 'Enter', keyCode: 229 })
    expect(onSearch).not.toHaveBeenCalled()
  })
})
