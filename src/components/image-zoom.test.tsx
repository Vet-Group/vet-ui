// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FIT_VIEW, MAX_ZOOM, panBy, zoomAt } from '../lib/image-view'
import { ZoomFrame, ZoomThumb } from './image-zoom'

afterEach(cleanup)

describe('ZoomThumb', () => {
  it('shows a small picture that opens large in a wide dialog, with its download', async () => {
    const user = userEvent.setup()
    render(<ZoomThumb url="/files/front.png" alt="Print file" title="Print file front" missing="Chưa có print file" download />)

    expect(screen.queryByRole('dialog')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Xem lớn: Print file' }))

    const dialog = screen.getByRole('dialog', { name: 'Print file front' })
    expect(dialog.className).toContain('w-[min(880px')
    expect(within(dialog).getByRole('img', { name: 'Print file' }).getAttribute('src')).toBe('/files/front.png')
    expect(within(dialog).getByRole('link', { name: 'Tải' }).getAttribute('href')).toBe('/files/front.png')
    // The head's close button and the footer's share the name; the footer's is the last.
    await user.click(within(dialog).getAllByRole('button', { name: 'Đóng' }).at(-1)!)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('closes the large view and runs an action given for the picture', async () => {
    const user = userEvent.setup()
    const take = vi.fn()
    render(
      <ZoomThumb
        url="/files/front.png"
        alt="Print file"
        title="Print file front"
        missing="Chưa có print file"
        actions={[{ label: 'Duyệt file in', main: true, onClick: take }]}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Xem lớn: Print file' }))
    const dialog = screen.getByRole('dialog', { name: 'Print file front' })
    expect(within(dialog).queryByRole('link', { name: 'Tải' })).toBeNull()
    await user.click(within(dialog).getByRole('button', { name: 'Duyệt file in' }))
    expect(take).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('says what is missing, with nothing to open, when there is no picture', () => {
    render(<ZoomThumb url={null} alt="Print file" title="Print file front" missing="Chưa có print file" />)

    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText('Chưa có print file')).toBeTruthy()
    expect(screen.getByTitle('Chưa có print file')).toBeTruthy()
  })

  it('shows an icon, not a broken picture with its alt text, when the picture fails to load', () => {
    const { rerender } = render(<ZoomThumb url="/files/broken.png" alt="Lần 1 · ảnh 3" title="Lần 1" missing="" />)
    fireEvent.error(screen.getByRole('img', { name: 'Lần 1 · ảnh 3' }))

    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByRole('button', { name: 'Xem lớn: Lần 1 · ảnh 3' }).querySelector('svg')).toBeTruthy()
    // Another picture is tried again.
    rerender(<ZoomThumb url="/files/fixed.png" alt="Lần 2 · ảnh 1" title="Lần 2" missing="" />)
    expect(screen.getByRole('img', { name: 'Lần 2 · ảnh 1' })).toBeTruthy()
  })
  it('shows the small copy in the box, lazily and with its size, falls back to the original, and opens the original large', async () => {
    render(<ZoomThumb url="/files/round.png" preview="https://thumbs.example.test/r/abc/thumb/1.webp" alt="Lần 1 · ảnh 1" title="Lần 1" missing="" />)
    const image = screen.getByRole('img', { name: 'Lần 1 · ảnh 1' })
    expect(image.getAttribute('src')).toBe('https://thumbs.example.test/r/abc/thumb/1.webp')
    expect([image.getAttribute('loading'), image.getAttribute('decoding'), image.getAttribute('width'), image.getAttribute('height')]).toEqual(['lazy', 'async', '64', '64'])
    // An image whose copy is not made yet shows its original instead of an icon.
    fireEvent.error(image)
    expect(screen.getByRole('img', { name: 'Lần 1 · ảnh 1' }).getAttribute('src')).toBe('/files/round.png')
    await userEvent.click(screen.getByRole('button', { name: 'Xem lớn: Lần 1 · ảnh 1' }))
    expect(within(screen.getByRole('dialog')).getAllByRole('img').map((img) => img.getAttribute('src'))).toContain('/files/round.png')
  })
})

describe('ZoomFrame', () => {
  const frame = () => screen.getByRole('button', { name: 'Xem lớn: Print file' })

  it('takes the shape of the file, showing it whole, from its measures before anything loads', () => {
    render(<ZoomFrame url="/files/front.png" alt="Print file" title="Print file front" width={4050} height={4650} />)
    expect(frame().getAttribute('style')).toContain('aspect-ratio: 4050 / 4650')
    const picture = screen.getByRole('img', { name: 'Print file' })
    expect(picture.className).toContain('object-contain')
    expect(picture.className).toContain('absolute')
    expect(picture.className).not.toContain('object-cover')
  })

  it('takes the shape of the picture once loaded when the file was not measured', () => {
    render(<ZoomFrame url="/files/front.png" alt="Print file" title="Print file front" />)
    expect(frame().getAttribute('style')).toContain('aspect-ratio: 1 / 1')
    const picture = screen.getByRole('img', { name: 'Print file' })
    Object.defineProperty(picture, 'naturalWidth', { value: 300 })
    Object.defineProperty(picture, 'naturalHeight', { value: 500 })
    fireEvent.load(picture)
    expect(frame().getAttribute('style')).toContain('aspect-ratio: 300 / 500')
  })

  it('opens the large view with the original file to download, and closes on Escape and on the backdrop', async () => {
    const user = userEvent.setup()
    render(<ZoomFrame url="/files/front.png" alt="Print file" title="Print file front" width={10} height={20} />)
    await user.click(frame())
    expect(within(screen.getByRole('dialog', { name: 'Print file front' })).getByRole('link', { name: 'Tải' }).getAttribute('href')).toBe('/files/front.png')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    await user.click(frame())
    expect(screen.getByRole('dialog')).toBeTruthy()
    // Radix starts listening for a press outside on the turn after the dialog opens.
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)))
    await user.click(document.querySelector('.bg-overlay') as Element)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
})

describe('the large view', () => {
  const open = async () => {
    const user = userEvent.setup()
    render(<ZoomFrame url="/files/front.png" alt="Print file" title="Print file front" width={10} height={20} />)
    await user.click(screen.getByRole('button', { name: 'Xem lớn: Print file' }))
    const dialog = within(screen.getByRole('dialog'))
    const area = dialog.getByTestId('zoom-area')
    area.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 400 }) as DOMRect
    // The transform and the squares sit on the box of the picture, which takes the picture's shape once it loads.
    return { user, dialog, area, picture: dialog.getByTestId('zoom-picture'), image: dialog.getByRole('img', { name: 'Print file' }) }
  }

  it('opens whole on squares under the picture only, and zooms with the buttons and back to the fit', async () => {
    const { user, dialog, area, picture, image } = await open()
    // A picture narrower than the box leaves plain room beside it, not squares that look like part of the file.
    expect(area.className).not.toContain('repeating-conic-gradient')
    expect(picture.className).not.toContain('repeating-conic-gradient')
    Object.defineProperty(image, 'naturalWidth', { value: 300 })
    Object.defineProperty(image, 'naturalHeight', { value: 500 })
    fireEvent.load(image)
    expect(picture.className).toContain('repeating-conic-gradient')
    expect(picture.style.aspectRatio).toBe('300 / 500')
    expect(picture.style.width).toBe('min(100%, 42vh)')
    expect(picture.style.transform).toBe('translate(0px, 0px) scale(1)')
    expect((dialog.getByRole('button', { name: 'Thu nhỏ' }) as HTMLButtonElement).disabled).toBe(true)
    await user.click(dialog.getByRole('button', { name: 'Phóng to' }))
    expect(picture.style.transform).toContain('scale(1.25)')
    expect(dialog.getByText('125%')).toBeTruthy()
    await user.click(dialog.getByRole('button', { name: 'Thu nhỏ' }))
    expect(picture.style.transform).toContain('scale(1)')
    await user.click(dialog.getByRole('button', { name: 'Phóng to' }))
    await user.click(dialog.getByRole('button', { name: 'Vừa khung' }))
    expect(picture.style.transform).toBe('translate(0px, 0px) scale(1)')
  })

  it('zooms with the wheel without scrolling the window under it', async () => {
    const { area, picture } = await open()
    const wheel = new WheelEvent('wheel', { deltaY: -100, clientX: 200, clientY: 200, bubbles: true, cancelable: true })
    act(() => {
      area.dispatchEvent(wheel)
    })
    expect(wheel.defaultPrevented).toBe(true)
    expect(picture.style.transform).toContain('scale(1.25)')
    act(() => {
      area.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, clientX: 200, clientY: 200, bubbles: true, cancelable: true }))
    })
    expect(picture.style.transform).toContain('scale(1)')
  })

  it('moves by dragging only while zoomed, and stops when the button is let go', async () => {
    const { user, dialog, area, picture } = await open()
    const drag = (from: number, to: number) => {
      fireEvent.pointerDown(area, { clientX: from, clientY: from, pointerId: 1 })
      fireEvent.pointerMove(area, { clientX: to, clientY: to, pointerId: 1 })
      fireEvent.pointerUp(area, { pointerId: 1 })
    }
    drag(100, 120)
    expect(picture.style.transform).toBe('translate(0px, 0px) scale(1)')
    await user.click(dialog.getByRole('button', { name: 'Phóng to' }))
    drag(100, 120)
    expect(picture.style.transform).toBe('translate(20px, 20px) scale(1.25)')
    fireEvent.pointerMove(area, { clientX: 180, clientY: 180, pointerId: 1 })
    expect(picture.style.transform).toBe('translate(20px, 20px) scale(1.25)')
  })
})

describe('the view of a picture', () => {
  it('keeps the point under the pointer still and the zoom within its limits', () => {
    const view = zoomAt(FIT_VIEW, 2, 100, 0, 400, 400)
    expect(view).toEqual({ scale: 2, x: -100, y: 0 })
    expect(zoomAt(view, 100, 0, 0, 400, 400).scale).toBe(MAX_ZOOM)
    const back = zoomAt(view, 0.1, 0, 0, 400, 400)
    expect([back.scale, Math.abs(back.x), Math.abs(back.y)]).toEqual([1, 0, 0])
  })

  it('never lets the picture leave the box', () => {
    expect(panBy(FIT_VIEW, 50, 50, 400, 400)).toEqual(FIT_VIEW)
    expect(panBy({ scale: 2, x: 0, y: 0 }, 900, -900, 400, 400)).toEqual({ scale: 2, x: 200, y: -200 })
  })
})
