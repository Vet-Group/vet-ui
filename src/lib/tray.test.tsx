// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Tray } from '../components/ui/tray'

/** jsdom has no layout: a tray of `room` px whose entries are 200 px wide each, scrolled as far as a browser lets it. */
const WIDE = 200
let room = 340
let resized: () => void = () => undefined
let measured = 0
const at = new WeakMap<Element, number>()
const length = (tray: Element) => tray.children.length * WIDE

beforeEach(() => {
  room = 340
  vi.stubGlobal('ResizeObserver', class { constructor(run: () => void) { resized = run } observe() {} disconnect() {} })
  measured = 0
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => room)
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) { measured += 1; return Math.max(room, length(this)) })
  vi.spyOn(Element.prototype, 'scrollLeft', 'get').mockImplementation(function (this: Element) { return at.get(this) ?? 0 })
  vi.spyOn(Element.prototype, 'scrollLeft', 'set').mockImplementation(function (this: Element, to: number) { at.set(this, Math.min(Math.max(0, to), Math.max(0, length(this) - room))) })
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const tray = this.parentElement
    if (this.tagName !== 'BUTTON' || !tray) return new DOMRect(0, 0, room, 44)
    return new DOMRect([...tray.children].indexOf(this) * WIDE - tray.scrollLeft, 0, WIDE, 44)
  })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const options = ['Một', 'Hai', 'Ba', 'Bốn'].map((label) => ({ key: label, label }))
const draw = (value: string) => render(<Tray label="Các phần" options={options} value={value} onChange={() => undefined} />)
/** Drawn, and reported on once, as a browser does for what it starts to observe. */
const show = (value: string) => {
  const drawn = draw(value)
  act(() => resized())
  return drawn
}
const tray = () => screen.getByRole('group', { name: 'Các phần' })

it('opens with the chosen one in its middle and fades only the edge with more behind it', () => {
  show('Hai')
  expect(tray().scrollLeft).toBe(130)
  expect([tray().style.getPropertyValue('--fade-start'), tray().style.getPropertyValue('--fade-end')]).toEqual(['24px', '24px'])
  tray().scrollLeft = 460
  fireEvent.scroll(tray())
  expect(tray().style.getPropertyValue('--fade-end')).toBe('0px')
})

it('follows a new width, but not once a person has moved it', () => {
  show('Hai')
  room = 300
  act(() => resized())
  expect(tray().scrollLeft).toBe(150)
  tray().scrollLeft = 20
  room = 340
  act(() => resized())
  expect(tray().scrollLeft).toBe(20)
})

it('asks for no layout while it is being drawn, and follows a new choice at once', () => {
  const { rerender } = draw('Hai')
  expect(measured).toBe(0)
  act(() => resized())
  rerender(<Tray label="Các phần" options={options} value="Ba" onChange={() => undefined} />)
  expect(tray().scrollLeft).toBe(330)
})

it('measures as it opens where no observer does', () => {
  vi.stubGlobal('ResizeObserver', undefined)
  draw('Hai')
  expect(tray().scrollLeft).toBe(130)
})
