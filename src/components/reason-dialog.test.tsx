// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ReasonDialog, ReasonField } from './reason-dialog'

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

describe('ReasonDialog', () => {
  it('keeps confirm pressable, and a confirm with no reason turns the field red and focuses it without running', async () => {
    const run = vi.fn(async (reason: string) => `ok ${reason}`)
    const onDone = vi.fn()
    render(
      <ReasonDialog open title="Đóng việc" description="Ghi lý do" reasonLabel="Lý do" confirmLabel="Đóng việc"
        run={run} onClose={() => undefined} onDone={onDone} />,
    )
    const field = screen.getByRole('textbox', { name: 'Lý do' })
    const confirm = screen.getByRole('button', { name: 'Đóng việc' }) as HTMLButtonElement
    expect(confirm.disabled).toBe(false)
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(confirm)
    expect(screen.getByRole('alert').textContent).toBe('Cần ghi lý do.')
    fireEvent.change(field, { target: { value: '   ' } })
    fireEvent.click(confirm)
    expect(screen.getByRole('alert').textContent).toBe('Cần ghi lý do.')
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(field)
    expect(run).not.toHaveBeenCalled()
    fireEvent.change(field, { target: { value: ' khách huỷ ' } })
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(confirm)
    await waitFor(() => expect(onDone).toHaveBeenCalledWith('ok khách huỷ'))
    expect(run).toHaveBeenCalledWith('khách huỷ')
  })
})
