// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { FieldRow } from './field-row'

afterEach(cleanup)

const row = () => document.querySelector('[data-tone]') as HTMLElement

describe('FieldRow', () => {
  it('puts the label in a fixed column and wraps the value inside its own column', () => {
    render(<FieldRow label="Lý do">Khách đổi size</FieldRow>)
    expect(row().className).toContain('grid-cols-[88px_minmax(0,1fr)]')
    const label = row().firstElementChild as HTMLElement
    const value = row().lastElementChild as HTMLElement
    expect(label.textContent).toBe('Lý do')
    expect(value.textContent).toBe('Khách đổi size')
    expect(value.className).toContain('min-w-0')
    expect(value.className).toContain('[overflow-wrap:anywhere]')
  })

  it('keeps the same padding, radius and border width across tones', () => {
    for (const tone of ['none', 'info', 'warn'] as const) {
      render(
        <FieldRow label="Nhãn" tone={tone}>
          Giá trị
        </FieldRow>,
      )
      for (const name of ['px-2.5', 'py-1.5', 'rounded-control', 'border']) expect(row().className.split(' ')).toContain(name)
      cleanup()
    }
  })

  it('tints an info box and a changed field apart, and leaves a plain row untinted', () => {
    render(<FieldRow label="Nhãn">Giá trị</FieldRow>)
    expect(row().className).toContain('border-transparent')
    expect(row().className).not.toMatch(/bg-/)
    cleanup()

    render(
      <FieldRow label="Nhãn" tone="info">
        Giá trị
      </FieldRow>,
    )
    expect(row().className).toContain('bg-info-bg')
    expect((row().firstElementChild as HTMLElement).className).toContain('text-info')
    cleanup()

    render(
      <FieldRow label="Nhãn" tone="warn">
        Giá trị
      </FieldRow>,
    )
    expect(row().className).toContain('bg-warn-bg')
    expect(row().className).toContain('border-warn-line')
  })

  it('renders as a named section and keeps the attributes it is given', () => {
    render(
      <FieldRow as="section" aria-label="Lý do" label="Lý do" tone="info" valueClassName="whitespace-pre-line" data-field="reason">
        {'dòng 1\ndòng 2'}
      </FieldRow>,
    )
    const section = screen.getByRole('region', { name: 'Lý do' })
    expect(section.tagName).toBe('SECTION')
    expect(section.getAttribute('data-field')).toBe('reason')
    expect((section.lastElementChild as HTMLElement).className).toContain('whitespace-pre-line')
  })
})
