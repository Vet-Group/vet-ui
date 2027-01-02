// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Card, CardContent, CardHeader } from './card'
import { Press } from './press'
import { Table } from './table'
import { Tick } from './tick'
import { EmptyLine } from '../empty-state'

afterEach(cleanup)

it('a press sends no form and keeps what the screen gives it', () => {
  render(<Press link className="text-right" aria-label="mở" disabled>x</Press>)
  const press = screen.getByRole('button', { name: 'mở' })
  expect(press.getAttribute('type')).toBe('button')
  expect(press.className).toContain('underline')
  expect(press.className).not.toContain('text-left')
  expect((press as HTMLButtonElement).disabled).toBe(true)
})

it('a table of a screen may keep its borders apart', () => {
  render(<Table aria-label="sổ" className="border-separate"><tbody /></Table>)
  const { className } = screen.getByRole('table', { name: 'sổ' })
  expect(className).toContain('border-separate')
  expect(className).not.toContain('border-collapse')
})

it('a tick is the input of the browser', () => {
  render(<><Tick aria-label="a" defaultChecked /><Tick type="radio" aria-label="b" /></>)
  expect((screen.getByRole('checkbox', { name: 'a' }) as HTMLInputElement).checked).toBe(true)
  expect(screen.getByRole('radio', { name: 'b' })).toBeTruthy()
})

it('a card has its title as a heading, and an empty line is a sentence', () => {
  render(<Card aria-label="thẻ"><CardHeader title="Tồn" aside="3" /><CardContent><EmptyLine>Chưa có gì.</EmptyLine></CardContent></Card>)
  expect(screen.getByRole('region', { name: 'thẻ' }).className).toContain('vet-card')
  expect(screen.getByRole('heading', { level: 2, name: 'Tồn' })).toBeTruthy()
  expect(screen.getByText('Chưa có gì.').tagName).toBe('P')
})

describe('Press inline', () => {
  it('is marked, so that a phone keeps the line of text as it is', () => {
    render(
      <p>
        Not loaded. <Press inline>Again</Press> <Press>Row</Press>
      </p>,
    )
    expect(screen.getByRole('button', { name: 'Again' }).hasAttribute('data-inline')).toBe(true)
    expect(screen.getByRole('button', { name: 'Row' }).hasAttribute('data-inline')).toBe(false)
  })
})
