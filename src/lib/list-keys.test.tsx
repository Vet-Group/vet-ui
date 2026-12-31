// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useListKeys, type ListKeysOptions } from './list-keys'

afterEach(cleanup)

function List(options: ListKeysOptions) {
  const keys = useListKeys(options)
  return (
    <form onSubmit={() => expect.unreachable('the form was sent')}>
      <input aria-label="Tìm" {...keys.inputProps} />
      <output>{keys.current}</output>
    </form>
  )
}
const key = (name: string, more = {}) => fireEvent.keyDown(screen.getByRole('combobox'), { key: name, ...more })
const at = () => screen.getByRole('status').textContent

it('marks nothing until an arrow, then goes round the ends', () => {
  const onPick = vi.fn()
  render(<List count={3} onPick={onPick} />)
  expect(at()).toBe('-1')
  key('Enter')
  expect(onPick).not.toHaveBeenCalled()
  key('ArrowUp')
  expect(at()).toBe('2')
  key('ArrowDown')
  expect(at()).toBe('0')
  key('Enter')
  expect(onPick).toHaveBeenCalledWith(0)
})

it('leaves every key to an input method that composes a word', () => {
  const onPick = vi.fn()
  render(<List count={3} start={0} onPick={onPick} />)
  for (const composing of [{ isComposing: true }, { keyCode: 229 }]) for (const name of ['ArrowDown', 'Enter', 'Escape']) expect(key(name, composing)).toBe(true)
  expect(at()).toBe('0')
  expect(onPick).not.toHaveBeenCalled()
})

it('keeps Home and End for the text, and Escape for what is around, unless the list asks for them', () => {
  const { rerender } = render(<List count={3} onPick={vi.fn()} />)
  expect(key('End')).toBe(true)
  expect(key('Escape')).toBe(true)
  rerender(<List count={3} onPick={vi.fn()} ends onEscape={() => true} />)
  expect(key('End')).toBe(false)
  expect(at()).toBe('2')
  expect(key('Escape')).toBe(false)
})

it('falls back to its start when the list gets shorter than the mark', () => {
  const { rerender } = render(<List count={3} onPick={vi.fn()} />)
  key('ArrowUp')
  rerender(<List count={1} onPick={vi.fn()} />)
  expect(at()).toBe('-1')
})
