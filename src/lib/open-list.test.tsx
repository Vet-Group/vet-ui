// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useEscapeForOpenList } from './open-list'

function Screen() {
  useEscapeForOpenList()
  return <select aria-label="Kho" />
}

describe('useEscapeForOpenList', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  // jsdom knows no `:open`: the answer is given by hand
  it.each([
    [true, 0],
    [false, 1],
  ])('with the list open %s, the layer around hears Escape %i times', (open, heard) => {
    const layer = vi.fn()
    document.addEventListener('keydown', layer, true)
    const { getByRole } = render(<Screen />)
    const select = getByRole('combobox')
    vi.spyOn(select, 'matches').mockImplementation((selector) => selector === ':open' && open)
    fireEvent.keyDown(select, { key: 'Escape' })
    expect(layer).toHaveBeenCalledTimes(heard)
    document.removeEventListener('keydown', layer, true)
  })
})
