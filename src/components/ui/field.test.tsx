// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { Field, Input } from './field'

afterEach(cleanup)

describe('Field', () => {
  it('announces an error that appears and keeps the input described by it', () => {
    const view = render(
      <Field label="Số lượng">
        <Input />
      </Field>,
    )
    expect(screen.queryByRole('alert')).toBeNull()
    view.rerender(
      <Field label="Số lượng" error="Nhập số lớn hơn 0">
        <Input />
      </Field>,
    )
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toBe('Nhập số lớn hơn 0')
    const input = screen.getByRole('textbox', { name: 'Số lượng' })
    expect(input.getAttribute('aria-describedby')).toBe(alert.id)
    expect(input.getAttribute('aria-invalid')).toBe('true')
  })

  it('does not announce help text', () => {
    render(
      <Field label="Ghi chú" hint="Không bắt buộc">
        <Input />
      </Field>,
    )
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
