// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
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
