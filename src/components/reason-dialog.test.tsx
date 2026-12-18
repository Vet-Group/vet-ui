// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ReasonField } from './reason-dialog'

afterEach(cleanup)

describe('ReasonField', () => {
  it('stays plain until it is given an error, then marks the text area invalid and announces why', () => {
    const view = render(<ReasonField value="" onChange={() => undefined} label="Lý do" />)
    const field = screen.getByRole('textbox', { name: 'Lý do' })
    expect(field.getAttribute('aria-invalid')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    view.rerender(<ReasonField value="" onChange={() => undefined} label="Lý do" error="Cần ghi lý do." />)
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toBe('Cần ghi lý do.')
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(field.getAttribute('aria-describedby')).toBe(alert.id)
    expect(field.getAttribute('maxlength')).toBe('500')
  })
})
