// @vitest-environment jsdom
import { cleanup, createEvent, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { REST_PAINT, RING_PAINTS, RingChart, ringParts, type RingPart } from './ring'

afterEach(cleanup)

const Where = () => <output>{useLocation().pathname}</output>
const draw = (parts: RingPart[]) =>
  render(
    <MemoryRouter>
      <RingChart label="Theo bước" parts={parts} middle="đơn đang mở" empty="Không có đơn đang mở" />
      <Where />
    </MemoryRouter>,
  )
const figure = () => screen.getByRole('figure', { name: 'Theo bước' })
const part = (key: string, value: number) => ({ key, label: key.toUpperCase(), value, to: `/${key}` })
const slice = (key: string) => figure().querySelector(`[data-part="${key}"]`)!
/** A finger on the slice; jsdom gives the click of `userEvent` no kind of pointer. */
const touch = (key: string) => {
  const event = createEvent.click(slice(key))
  Object.defineProperty(event, 'pointerType', { value: 'touch' })
  fireEvent(slice(key), event)
}

it('keeps the order given and a colour for each of five; the others are one part that lists them', () => {
  const parts = ringParts([part('a', 9), part('b', 0), part('c', 8), part('d', 7), part('e', 6), part('f', 5), part('g', 4), part('h', 3)])
  expect(parts.map(({ key, value }) => [key, value])).toEqual([['a', 9], ['c', 8], ['d', 7], ['e', 6], ['f', 5], ['rest', 7]])
  expect(parts.map(({ paint }) => paint)).toEqual([...RING_PAINTS, REST_PAINT])
  expect(parts.at(-1)!.rest!.map(({ key }) => key)).toEqual(['g', 'h'])
  expect(ringParts(['a', 'b', 'c', 'd', 'e', 'f'].map((key) => part(key, 1))).at(-1)!.label).toBe('F')
})

it('opens the same list from the slice and from its row, and the late ones from theirs', () => {
  draw([{ ...part('a', 30), paint: RING_PAINTS[0]!, late: { value: 6, to: '/a-late' } }, { ...part('b', 10), paint: RING_PAINTS[1]! }])
  const rows = within(figure()).getAllByRole('listitem')
  expect(rows.map((row) => row.textContent)).toEqual(['A6 trễ3075%', 'B1025%'])
  expect(slice('a').getAttribute('href')).toBe('/a')
  expect(within(rows[0]!).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/a', '/a-late'])
  expect(figure().textContent).toContain('40đơn đang mở')
  // the red edge is as much of the part as is late: 6 of 30, of a part that takes 75 less the gap
  const edges = figure().querySelectorAll('.rc-edge')
  expect(edges).toHaveLength(1)
  expect(parseFloat(edges[0]!.getAttribute('stroke-dasharray')!)).toBeCloseTo((75 - 0.9) / 5, 5)
})

it('names the part pointed at; a finger names it first and opens it the second time', async () => {
  draw(ringParts([part('a', 30), part('b', 10)]))
  await userEvent.hover(within(figure()).getAllByRole('listitem')[1]!)
  expect(figure().textContent).toContain('B, 25%')
  await userEvent.unhover(figure())
  touch('a')
  expect(figure().textContent).toContain('A, 75%')
  expect(screen.getByRole('status').textContent).toBe('/')
  touch('a')
  expect(screen.getByRole('status').textContent).toBe('/a')
})

it('opens "Khác" in place, from the slice and from the row', async () => {
  draw(ringParts([part('a', 5), part('b', 4), part('c', 3)], 1))
  await userEvent.click(screen.getByRole('button', { name: 'Khác (2)' }))
  expect(within(figure()).getAllByRole('link').map((link) => link.textContent)).toEqual(['A', 'B', 'C'])
  await userEvent.click(slice('rest'))
  expect(screen.queryByRole('link', { name: 'B' })).toBeNull()
  expect(screen.getByRole('status').textContent).toBe('/')
})

it('says so when there is nothing to count, without an empty ring', () => {
  draw(ringParts([part('a', 0)]))
  expect(screen.getByText('Không có đơn đang mở')).toBeTruthy()
  expect(screen.queryByRole('figure')).toBeNull()
})

it('gives a part the colour it always has, and folds those without one', () => {
  const parts = ringParts([{ ...part('a', 9), colour: 3 }, part('b', 8), { ...part('c', 7), colour: 1 }, part('d', 6)])
  expect(parts.map(({ key, paint }) => [key, paint])).toEqual([['a', RING_PAINTS[2]], ['c', RING_PAINTS[0]], ['rest', REST_PAINT]])
})
