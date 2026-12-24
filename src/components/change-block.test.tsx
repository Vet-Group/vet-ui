// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ChangeBlock } from './change-block'

afterEach(cleanup)

const field = (name: string) => document.querySelector(`[data-field="${name}"]`) as HTMLElement

describe('ChangeBlock', () => {
  it('names the block by its title', () => {
    render(<ChangeBlock title="Thay đổi" fields={[{ field: 'qty', label: 'Số lượng', state: 'kept', value: 2 }]} />)
    expect(screen.getByRole('region', { name: 'Thay đổi' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Thay đổi' })).toBeTruthy()
  })

  it('puts what leads a row above its label, and leaves the label alone without it', () => {
    render(
      <ChangeBlock
        title="Thay đổi"
        fields={[
          { field: 'a', label: 'DECAL-01', state: 'kept', value: 2, lead: <img alt="" data-testid="lead" /> },
          { field: 'b', label: 'DECAL-02', state: 'kept', value: 3 },
        ]}
      />,
    )
    const led = field('a')
    const lead = within(led).getByTestId('lead')
    expect(lead.compareDocumentPosition(within(led).getByText('DECAL-01')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(led.textContent).toBe('DECAL-012 · giữ nguyên')
    const plain = field('b')
    expect(plain.firstElementChild?.textContent).toBe('DECAL-02')
    expect(plain.firstElementChild?.children).toHaveLength(0)
  })

  it('tints a changed field and reads it old → new with its note', () => {
    render(<ChangeBlock title="Thay đổi" fields={[{ field: 'qty', label: 'Số lượng', state: 'changed', before: 1, value: 4, note: 'tăng 3' }]} />)
    const row = field('qty')
    expect(row.getAttribute('data-changed')).toBe('true')
    expect(row.getAttribute('data-tone')).toBe('warn')
    const old = row.querySelector('del') as HTMLElement
    const now = row.querySelector('strong') as HTMLElement
    expect(old.textContent).toBe('1')
    expect(old.className).toContain('text-secondary')
    expect(old.className).not.toMatch(/text-xs/)
    expect(now.textContent).toBe('4')
    expect(now.className).toContain('font-semibold')
    expect(old.compareDocumentPosition(now) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(row.querySelector('[aria-hidden="true"]')?.textContent).toBe('→')
    for (const label of ['Trước', 'Sau']) expect(within(row).getByText(label).className).toContain('sr-only')
    expect(row.textContent).toContain('· tăng 3')
    expect(row.textContent).not.toContain('giữ nguyên')
  })

  it('shows a kept field once, muted, with giữ nguyên and no tint', () => {
    render(<ChangeBlock title="Thay đổi" fields={[{ field: 'qty', label: 'Số lượng', state: 'kept', value: 2 }]} />)
    const row = field('qty')
    expect(row.getAttribute('data-changed')).toBe('false')
    expect(row.getAttribute('data-tone')).toBe('none')
    expect(row.textContent).toBe('Số lượng2 · giữ nguyên')
    expect(row.querySelector('del, strong')).toBeNull()
    expect(within(row).getByText(/^2/).className).toContain('text-secondary')
  })

  it('marks only the highlighted parts of a changed value', () => {
    render(
      <ChangeBlock
        title="Thay đổi"
        fields={[
          {
            field: 'variant',
            label: 'Biến thể',
            state: 'changed',
            before: { parts: [{ text: 'Sand', highlight: false }, { text: 'M', highlight: true }] },
            value: { parts: [{ text: 'Sand', highlight: false }, { text: 'L', highlight: true }] },
          },
        ]}
      />,
    )
    const row = field('variant')
    expect([...row.querySelectorAll('[data-diff]')].map((entry) => [entry.tagName, entry.textContent])).toEqual([
      ['DEL', 'M'],
      ['STRONG', 'L'],
    ])
    expect(row.textContent).toBe('Biến thểTrước Sand / M→Sau Sand / L')
  })

  it('joins the parts of a kept value without marking them', () => {
    render(
      <ChangeBlock
        title="Thay đổi"
        fields={[{ field: 'variant', label: 'Biến thể', state: 'kept', value: { parts: [{ text: 'Sand', highlight: true }, { text: 'M', highlight: false }] } }]}
      />,
    )
    expect(field('variant').textContent).toBe('Biến thểSand / M · giữ nguyên')
    expect(field('variant').querySelectorAll('[data-diff]')).toHaveLength(0)
  })

  it('shows a value whose old side is not known once, as it is', () => {
    render(<ChangeBlock title="Thay đổi" fields={[{ field: 'variant', label: 'Biến thể', state: 'unknown-before', value: 'Sand / L' }]} />)
    const row = field('variant')
    expect(row.getAttribute('data-changed')).toBe('false')
    expect(row.textContent).toBe('Biến thểSau Sand / L')
    expect(within(row).getByText('Sau').className).toContain('sr-only')
    expect(row.textContent).not.toContain('giữ nguyên')
  })
})
