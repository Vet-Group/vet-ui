// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { matchesText } from '../lib/search-text'
import { keepOpenWhileSearching, SearchPicker, useSearchText } from './search-picker'

afterEach(cleanup)

interface Item {
  id: string
  name: string
}
const ITEMS: Item[] = [
  { id: 'a', name: 'Áo thun mẫu' },
  { id: 'b', name: 'Áo khoác mẫu' },
  { id: 'c', name: 'Đồng hồ mẫu' },
]
const asked = vi.fn()
const useItems = (q: string, enabled: boolean) => {
  asked(q, enabled)
  return { data: ITEMS.filter((item) => matchesText(item.name, q)), loading: false }
}

function Picker({ initial = null, onChange = vi.fn(), ...rest }: { initial?: string | null; onChange?: (id: string | null) => void; escapeClears?: boolean }) {
  const [value, setValue] = useState(initial)
  const search = useSearchText()
  const found = useItems(search.q, !value)
  return (
    <SearchPicker
      label="Hàng"
      listLabel="Hàng tìm được"
      placeholder="Tìm"
      value={value}
      onChange={(id) => {
        setValue(id)
        onChange(id)
      }}
      search={search}
      found={found}
      idOf={(item) => item.id}
      linesOf={(item) => ({ title: item.name, detail: item.id })}
      empty={(q) => `Không có "${q}".`}
      {...rest}
    />
  )
}
const box = () => screen.getByRole('combobox', { name: 'Hàng' }) as HTMLInputElement

describe('SearchPicker', () => {
  it('searches once the typing stops, picks with the keyboard, and gives the focus to "Đổi" and back', async () => {
    const onChange = vi.fn()
    render(<Picker onChange={onChange} />)
    await userEvent.type(box(), 'dong')
    expect(await screen.findByRole('option', { name: /Đồng hồ/ })).toBeTruthy()
    await vi.waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1))
    expect(asked.mock.calls.some(([q]) => q === 'do')).toBe(false)
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenLastCalledWith('c')
    expect(screen.getByRole('group', { name: 'Hàng' }).textContent).toContain('Đồng hồ mẫu')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Đổi' }))
    // Nothing is asked of the server while one is chosen.
    expect(asked.mock.lastCall?.[1]).toBe(false)
    await userEvent.keyboard('{Enter}')
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(document.activeElement).toBe(box())
    expect(box().value).toBe('')
  })

  it('takes no option with the Enter that ends a word of an input method', async () => {
    const onChange = vi.fn()
    render(<Picker onChange={onChange} />)
    box().focus()
    await userEvent.keyboard('{ArrowDown}')
    fireEvent.compositionStart(box())
    fireEvent.keyDown(box(), { key: 'Enter', isComposing: true })
    fireEvent.compositionEnd(box(), { data: 'áo' })
    fireEvent.keyDown(box(), { key: 'Enter', keyCode: 229 })
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.keyDown(box(), { key: 'Enter' })
    expect(onChange).toHaveBeenCalledWith('a')
  })

  it('shows a choice made before it opened by its id', () => {
    render(<Picker initial="x-9" />)
    expect(screen.getByRole('group', { name: 'Hàng' }).textContent).toContain('x-9')
  })

  it('empties the search with Escape before the dialog around it may close', async () => {
    const around = vi.fn((event: KeyboardEvent) => keepOpenWhileSearching(event))
    document.addEventListener('keydown', around, true)
    render(<Picker escapeClears />)
    await userEvent.type(box(), 'ao')
    await userEvent.keyboard('{Escape}')
    expect(around.mock.lastCall?.[0].defaultPrevented).toBe(true)
    expect(box().value).toBe('')
    await userEvent.keyboard('{Escape}')
    expect(around.mock.lastCall?.[0].defaultPrevented).toBe(false)
    document.removeEventListener('keydown', around, true)
  })
})
