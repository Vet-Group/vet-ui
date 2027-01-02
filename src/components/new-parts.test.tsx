// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BottomBar, Count } from '../layout/frame'
import { setupPlainGlass } from '../lib/plain-glass'
import { fadeEdges } from '../lib/tray'
import { Message } from './message'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader } from './ui/card'
import { Figure } from './ui/figure'
import { Tooltip } from './ui/tooltip'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  localStorage.clear()
  document.documentElement.removeAttribute('data-plain')
})

describe('parts of the set', () => {
  it('a card is a pane with its title', () => {
    render(<Card><CardHeader title="Đơn mới" aside={<Button>Xem</Button>} /><CardContent>Nội dung</CardContent></Card>)
    expect(screen.getByRole('heading', { name: 'Đơn mới' }).closest('.vet-card')).toBeTruthy()
  })

  it('a number opens its list, and says its level by more than its colour', () => {
    render(<MemoryRouter><Figure label="Trễ hạn" value="3" unit="đơn" tone="act" to="/late" /><Figure label="Đã giao" value="9" /></MemoryRouter>)
    const late = screen.getByRole('link', { name: /Trễ hạn/ })
    expect(late.getAttribute('data-tone')).toBe('act')
    expect(late.querySelector('svg')).toBeTruthy()
    expect(screen.getByText('Đã giao').closest('[data-tone]')).toBeNull()
  })

  it('a number may open a page outside the app', () => {
    render(<Figure label="Đã trả" value="4" href="https://example.test/paid" />)
    expect(screen.getByRole('link', { name: /Đã trả/ }).getAttribute('href')).toBe('https://example.test/paid')
  })

  it('a tooltip is in the page only while it shows, and describes its control then', () => {
    render(<Tooltip text="Gửi lại cho khách"><Button aria-label="Gửi lại" /></Tooltip>)
    const button = screen.getByRole('button', { name: 'Gửi lại' })
    expect(screen.queryByText('Gửi lại cho khách')).toBeNull()
    act(() => button.focus())
    expect(document.getElementById(button.getAttribute('aria-describedby')!)?.textContent).toBe('Gửi lại cho khách')
    act(() => button.blur())
    expect(screen.queryByText('Gửi lại cho khách')).toBeNull()
  })

  it('a tooltip that holds a list stays while the pointer reaches it and while it scrolls; the page scrolling closes it', () => {
    vi.useFakeTimers()
    render(<Tooltip text={<span>Một danh sách</span>}><Button aria-label="Rủi ro" /></Tooltip>)
    const button = screen.getByRole('button', { name: 'Rủi ro' })
    act(() => button.focus())
    fireEvent.pointerLeave(button.parentElement!)
    act(() => vi.advanceTimersByTime(100))
    fireEvent.pointerEnter(button.parentElement!)
    act(() => vi.advanceTimersByTime(500))
    fireEvent.scroll(screen.getByText('Một danh sách'))
    expect(screen.getByText('Một danh sách')).toBeTruthy()
    fireEvent.scroll(document)
    expect(screen.queryByText('Một danh sách')).toBeNull()
  })

  it('a note of our own says in words that the other side does not see it', () => {
    render(<Message by="Mẫu An" at="09:00" own inside>Chờ kho</Message>)
    expect(screen.getByText('Ghi chú nội bộ')).toBeTruthy()
    expect(screen.getByText('Chờ kho').hasAttribute('data-inside')).toBe(true)
  })

  it('the bar at the foot is named, and a count is read with what it counts', () => {
    render(<><Count value={120} of="việc" /><BottomBar aria-label="Thanh dưới"><Count value={0} of="việc" /></BottomBar></>)
    expect(screen.getByText('99+').textContent).toBe('99+ việc')
    expect(screen.getByRole('navigation', { name: 'Thanh dưới' }).textContent).toBe('')
  })
})

describe('the fade of a tray', () => {
  const tray = (scrollLeft: number, clientWidth = 200, scrollWidth = 400) => {
    const element = document.createElement('div')
    for (const [name, value] of Object.entries({ scrollLeft, clientWidth, scrollWidth })) Object.defineProperty(element, name, { value })
    fadeEdges(element)
    return [element.hasAttribute('data-fade'), element.style.getPropertyValue('--fade-start'), element.style.getPropertyValue('--fade-end')]
  }
  it('is on the side that holds more, and nowhere when all of it fits', () => {
    expect(tray(0)).toEqual([true, '0px', '24px'])
    expect(tray(80)).toEqual([true, '24px', '24px'])
    expect(tray(200)).toEqual([true, '24px', '0px'])
    expect(tray(0, 400)).toEqual([false, '0px', '0px'])
  })
})

describe('solid in place of glass', () => {
  const plain = () => document.documentElement.hasAttribute('data-plain')
  const machine = (hardwareConcurrency: number, deviceMemory?: number) => vi.stubGlobal('navigator', { hardwareConcurrency, deviceMemory })

  it('is for a machine with little memory or few cores, at once', () => {
    machine(8, 4)
    setupPlainGlass()
    expect(plain()).toBe(true)
  })

  it('asks a strong machine about its graphics card once, after the page is drawn, and keeps the answer', () => {
    vi.useFakeTimers()
    machine(8, 8)
    const ask = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    setupPlainGlass()
    expect(plain()).toBe(false)
    vi.advanceTimersByTime(2000)
    expect(plain()).toBe(true)
    setupPlainGlass()
    vi.advanceTimersByTime(2000)
    expect(ask).toHaveBeenCalledTimes(1)
    expect(plain()).toBe(true)
    ask.mockRestore()
  })
})
