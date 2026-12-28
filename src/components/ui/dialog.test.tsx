// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { Dialog, DialogBody, DialogContent, DialogFooter } from './dialog'

afterEach(cleanup)

function Opened({ size }: { size?: 'normal' | 'wide' }) {
  const [open, setOpen] = useState(true)
  return (
    <>
      <p>{open ? 'open' : 'closed'}</p>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Đặt ở AnPrints" description="Đơn BV-1001" size={size}>
          <DialogBody>
            <label>
              Lý do
              <input />
            </label>
          </DialogBody>
          <DialogFooter>
            <button type="button">Đặt</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

describe('DialogContent', () => {
  it('sits in the middle of the screen, the size of a short form unless asked wide', () => {
    render(<Opened />)
    const normal = screen.getByRole('dialog', { name: 'Đặt ở AnPrints' })
    expect(normal.className).toContain('left-1/2')
    expect(normal.className).toContain('w-[min(480px,calc(100vw-32px))]')
    cleanup()

    render(<Opened size="wide" />)
    const wide = screen.getByRole('dialog', { name: 'Đặt ở AnPrints' })
    expect(wide.className).toContain('w-[min(640px,calc(100vw-32px))]')
    expect(wide.className).toContain('max-h-[90dvh]')
    // From the foot of the screen and as wide as it on a phone (V5.1 F3).
    expect(wide.className).toContain('mobile:bottom-0')
    expect(wide.className).toContain('mobile:w-full')
    expect(wide.className).not.toContain('w-[min(480px')
  })

  it('keeps its buttons at the bottom, and closes with Escape', async () => {
    render(<Opened size="wide" />)
    const footer = screen.getByRole('button', { name: 'Đặt' }).parentElement!
    expect(footer.className).toContain('sticky')
    expect(screen.getByText('Đơn BV-1001')).toBeTruthy()

    await userEvent.setup().keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByText('closed')).toBeTruthy()
  })

  it.each([
    ['stays in the page', false, false],
    ['is taken out of the page as it closes', true, false],
    ['has a field that takes the focus by itself', false, true],
  ])('gives the focus back to the button that opened it, when it %s', async (_name, leaves, autoFocus) => {
    function Screen() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button">Trước</button>
          <button type="button" onClick={() => setOpen(true)}>
            Mở
          </button>
          {open || !leaves ? (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogContent title="Trả lại">
                <input aria-label="Lý do" autoFocus={autoFocus} />
              </DialogContent>
            </Dialog>
          ) : null}
        </>
      )
    }
    render(<Screen />)
    const opener = screen.getByRole('button', { name: 'Mở' })
    await userEvent.click(opener)
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(document.activeElement).toBe(opener))
  })

  it('leaves the focus where the screen put it as the dialog closed', async () => {
    function Screen() {
      const [open, setOpen] = useState(false)
      const next = useRef<HTMLInputElement>(null)
      const change = (value: boolean) => {
        setOpen(value)
        if (!value) queueMicrotask(() => next.current?.focus())
      }
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Mở
          </button>
          <input aria-label="Tiếp theo" ref={next} />
          <Dialog open={open} onOpenChange={change}>
            <DialogContent title="Trả lại">Nội dung</DialogContent>
          </Dialog>
        </>
      )
    }
    render(<Screen />)
    await userEvent.click(screen.getByRole('button', { name: 'Mở' }))
    await userEvent.keyboard('{Escape}')
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(document.activeElement).toBe(screen.getByLabelText('Tiếp theo'))
  })

  it('leaves a sheet at the side the width it had', () => {
    render(
      <Dialog open>
        <DialogContent title="Thông báo" placement="right" size="wide">
          <p>x</p>
        </DialogContent>
      </Dialog>,
    )
    expect(screen.getByRole('dialog').className).not.toContain('880px')
  })
})
