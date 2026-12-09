// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEBOUNCE_MS,
  LINE_CHANGED,
  LineChangedBridge,
  NOTIFICATION,
  NotificationBridge,
  dispatchLineChanged,
  dispatchMissed,
  useChangeSignal,
  useLineChanged,
  useNotificationSignal,
} from './realtime'

// The socket itself is Frappe's; what is tested is what a screen does when the event arrives.
const emit = () => dispatchLineChanged()
let subscribed = ''
let sdkCallback: (() => void) | null = null
vi.mock('frappe-react-sdk', () => ({
  useFrappeEventListener: (event: string, callback: () => void) => {
    subscribed = event
    sdkCallback = callback
  },
}))

function Screen({ busy, refresh }: { busy: boolean; refresh: (asked: boolean) => void }) {
  const { pending, refreshNow } = useChangeSignal({ busy, refresh })
  return (
    <>
      <span data-testid="pending">{String(pending)}</span>
      <button onClick={refreshNow}>Làm mới</button>
    </>
  )
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const fire = () => act(() => emit())
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

describe('useChangeSignal', () => {
  it('listens to the event the server sends after a line changes, through the bridge', () => {
    const refresh = vi.fn()
    render(
      <>
        <LineChangedBridge />
        <Screen busy={false} refresh={refresh} />
      </>,
    )

    expect(subscribed).toBe(LINE_CHANGED)
    expect(LINE_CHANGED).toBe('vet_line_changed')
    act(() => sdkCallback?.())
    act(() => void vi.advanceTimersByTime(DEBOUNCE_MS))
    expect(refresh).toHaveBeenCalledWith(false)
  })

  it('reads again once, two seconds after the last event of a burst', () => {
    const refresh = vi.fn()
    render(<Screen busy={false} refresh={refresh} />)

    fire()
    wait(1500)
    fire()
    fire()
    wait(DEBOUNCE_MS - 1)
    expect(refresh).not.toHaveBeenCalled()
    wait(1)

    expect(refresh).toHaveBeenCalledOnce()
    expect(screen.getByTestId('pending').textContent).toBe('false')
  })

  it('does not move rows under a busy screen: it flags the change, and Làm mới applies it', () => {
    const refresh = vi.fn()
    render(<Screen busy refresh={refresh} />)

    fire()
    wait(DEBOUNCE_MS)
    expect(refresh).not.toHaveBeenCalled()
    expect(screen.getByTestId('pending').textContent).toBe('true')

    act(() => screen.getByRole('button').click())

    expect(refresh).toHaveBeenCalledOnce()
    expect(screen.getByTestId('pending').textContent).toBe('false')
  })

  it('reads at once when the screen stops being busy during the delay', () => {
    const refresh = vi.fn()
    const { rerender } = render(<Screen busy refresh={refresh} />)

    fire()
    wait(1000)
    rerender(<Screen busy={false} refresh={refresh} />)
    wait(DEBOUNCE_MS)

    expect(refresh).toHaveBeenCalledOnce()
  })

  it('tells the screen whether the person asked for the read or the server announced a change', () => {
    const refresh = vi.fn()
    render(<Screen busy={false} refresh={refresh} />)

    fire()
    wait(DEBOUNCE_MS)
    expect(refresh).toHaveBeenLastCalledWith(false)

    act(() => screen.getByRole('button').click())
    expect(refresh).toHaveBeenLastCalledWith(true)
  })

  it('does nothing after the screen is gone', () => {
    const refresh = vi.fn()
    const { unmount } = render(<Screen busy={false} refresh={refresh} />)

    fire()
    unmount()
    wait(DEBOUNCE_MS * 2)

    expect(refresh).not.toHaveBeenCalled()
  })
})

describe('useLineChanged', () => {
  function Open({ onChange }: { onChange: () => void }) {
    useLineChanged(onChange)
    return null
  }

  it('reads once after a burst of announcements, even while the screen is busy', () => {
    const onChange = vi.fn()
    render(<Open onChange={onChange} />)
    act(() => {
      emit()
      emit()
    })
    expect(onChange).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(1000))
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('reads nothing once the screen is gone', () => {
    const onChange = vi.fn()
    const view = render(<Open onChange={onChange} />)
    act(() => emit())
    view.unmount()
    act(() => void vi.advanceTimersByTime(5000))
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('dispatchMissed', () => {
  function Both({ onLine, onNotice }: { onLine: () => void; onNotice: () => void }) {
    useLineChanged(onLine)
    useNotificationSignal(onNotice)
    return null
  }

  it('makes every screen read once after the socket came back, through its own limit', () => {
    const onLine = vi.fn()
    const onNotice = vi.fn()
    render(<Both onLine={onLine} onNotice={onNotice} />)
    act(() => {
      dispatchMissed()
      dispatchMissed()
    })
    act(() => void vi.advanceTimersByTime(1000))
    expect(onLine).toHaveBeenCalledOnce()
    expect(onNotice).toHaveBeenCalledOnce()
  })
})

describe('LineChangedBridge', () => {
  function Open({ onChange }: { onChange: () => void }) {
    useLineChanged(onChange)
    return null
  }

  it('is the only SDK listener, and gives the event to every screen even when one of them renders again', () => {
    const first = vi.fn()
    const second = vi.fn()
    render(<LineChangedBridge />)
    expect(subscribed).toBe(LINE_CHANGED)
    const view = render(
      <>
        <Open onChange={first} />
        <Open onChange={second} />
      </>,
    )
    // A new inline handler on each render, as screens write them.
    view.rerender(
      <>
        <Open onChange={() => first()} />
        <Open onChange={second} />
      </>,
    )
    act(() => sdkCallback?.())
    act(() => void vi.advanceTimersByTime(1000))
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
  })
})

describe('NotificationBridge', () => {
  function Hears({ onNotice }: { onNotice: () => void }) {
    useNotificationSignal(onNotice)
    return null
  }

  it('is the only SDK listener, so a screen rendering again or closing never takes the notices from the shell', () => {
    const shell = vi.fn()
    const page = vi.fn()
    render(<NotificationBridge />)
    expect(subscribed).toBe(NOTIFICATION)
    render(<Hears onNotice={shell} />)
    const view = render(<Hears onNotice={page} />)
    // The page renders again with a new inline handler, then the person leaves it.
    view.rerender(<Hears onNotice={() => page()} />)
    act(() => sdkCallback?.())
    act(() => void vi.advanceTimersByTime(1000))
    expect(shell).toHaveBeenCalledTimes(1)
    expect(page).toHaveBeenCalledTimes(1)

    view.unmount()
    act(() => void vi.advanceTimersByTime(10_000))
    act(() => sdkCallback?.())
    act(() => void vi.advanceTimersByTime(1000))
    expect(shell).toHaveBeenCalledTimes(2)
    expect(page).toHaveBeenCalledTimes(1)
  })
})
