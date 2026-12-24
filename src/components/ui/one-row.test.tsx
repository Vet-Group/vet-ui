// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OneRow, TabBar } from './one-row'

const names = ['Một', 'Hai', 'Ba', 'Bốn', 'Năm']
let room = 0

/** Every tab is 100px wide in a bar of `room`. */
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.style.display === 'none' ? 0 : 100
  })
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => room)
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) {
    return Math.max(room, this.querySelectorAll(':scope > :not([data-more])').length * 100)
  })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function Tabs({ chosen, onPick = () => undefined, className }: { chosen: string; onPick?: (name: string) => void; className?: string }) {
  return (
    <TabBar role="tablist" aria-label="Thử" className={className}>
      {names.map((name) => (
        <button key={name} type="button" role="tab" aria-selected={name === chosen} onClick={() => onPick(name)}>
          {name}
        </button>
      ))}
    </TabBar>
  )
}
const shown = () => screen.getAllByRole('tab').map((tab) => tab.textContent)

describe('OneRow', () => {
  it('shows every tab and no "Thêm" when they fit', () => {
    room = 500
    render(<Tabs chosen="Một" />)
    expect(shown()).toEqual(names)
    expect(screen.queryByRole('button', { name: /Thêm/ })).toBeNull()
  })

  it('keeps the chosen tab in the row and puts the others in "Thêm"', () => {
    room = 330
    render(<Tabs chosen="Năm" />)
    expect(shown()).toEqual(['Một', 'Năm'])
    expect(screen.getByRole('button', { name: 'Thêm (3)' })).toBeTruthy()
  })

  it('lists only the tabs without room, and one of them picks and closes the list', () => {
    room = 330
    const onPick = vi.fn()
    render(<Tabs chosen="Một" onPick={onPick} />)
    fireEvent.click(screen.getByRole('button', { name: 'Thêm (3)' }))
    const list = screen.getByRole('dialog')
    expect([...list.querySelectorAll('button')].filter((tab) => tab.style.display !== 'none').map((tab) => tab.textContent)).toEqual(['Ba', 'Bốn', 'Năm'])
    fireEvent.click([...list.querySelectorAll('button')].find((tab) => tab.textContent === 'Bốn')!)
    expect(onPick).toHaveBeenCalledWith('Bốn')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shortens "Thêm" to its number beside a chosen tab that leaves no room for the words', () => {
    room = 180
    render(<Tabs chosen="Ba" />)
    expect(shown()).toEqual(['Ba'])
    expect(screen.getByRole('button', { name: 'Thêm (4)' }).textContent).toBe('+4')
  })

  it('hides nothing in a row that wraps', () => {
    room = 330
    render(
      <OneRow style={{ flexWrap: 'wrap' }}>
        {names.map((name) => (
          <button key={name} type="button" role="tab">
            {name}
          </button>
        ))}
      </OneRow>,
    )
    expect(shown()).toEqual(names)
  })

  it('takes a line between two groups away with the group after it', () => {
    room = 330
    render(
      <OneRow>
        {names.map((name, index) => [
          index === 3 ? <span key="line" data-testid="line" aria-hidden /> : null,
          <button key={name} type="button" role="tab">
            {name}
          </button>,
        ])}
      </OneRow>,
    )
    expect(screen.getByTestId('line').style.display).toBe('none')
    expect(screen.getByRole('button', { name: 'Thêm (3)' })).toBeTruthy()
  })
})
