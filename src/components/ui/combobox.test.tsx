// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { Combobox } from './combobox'
import { Field } from './field'

const SHOPS = [
  { value: 'a', label: 'Cửa hàng Lá Xanh' },
  { value: 'b', label: 'Cửa hàng Đồi Cỏ' },
  { value: 'c', label: 'Cửa hàng Biển Gió', disabled: true },
  { value: 'd', label: 'Cửa hàng Sao Mai' },
]
function Form({ error }: { error?: string }) {
  const [value, setValue] = useState('a')
  return (
    <>
      <Field label="Cửa hàng" error={error}>
        <Combobox options={SHOPS} value={value} onChange={setValue} />
      </Field>
      <output>{value}</output>
    </>
  )
}
const box = () => screen.getByRole('combobox', { name: /Cửa hàng/ }) as HTMLInputElement
const names = () => screen.queryAllByRole('option').map((option) => option.textContent)

afterEach(cleanup)

describe('Combobox', () => {
  it('shows what is chosen, and all of the list when it opens', async () => {
    render(<Form />)
    expect(box().value).toBe('Cửa hàng Lá Xanh')
    await userEvent.click(box())
    expect(names()).toHaveLength(4)
    expect(screen.getByRole('option', { selected: true }).textContent).toBe('Cửa hàng Lá Xanh')
  })

  it('finds words typed without their marks, and takes the one pointed at with Enter', async () => {
    render(<Form />)
    await userEvent.clear(box())
    await userEvent.type(box(), 'doi co')
    expect(names()).toEqual(['Cửa hàng Đồi Cỏ'])
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('status').textContent).toBe('b')
    expect(names()).toEqual([])
  })

  it('moves with the arrows, says where it is, and takes nothing that is off', async () => {
    render(<Form />)
    await userEvent.click(box())
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(document.getElementById(box().getAttribute('aria-activedescendant')!)?.textContent).toBe('Cửa hàng Biển Gió')
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('status').textContent).toBe('a')
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(screen.getByRole('status').textContent).toBe('d')
  })

  it('keeps the choice when it is left without one', async () => {
    render(<Form />)
    await userEvent.clear(box())
    await userEvent.type(box(), 'zzz')
    expect(screen.getByText('Không có lựa chọn nào khớp')).toBeTruthy()
    await userEvent.keyboard('{Escape}')
    expect(box().value).toBe('Cửa hàng Lá Xanh')
  })
})
