// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { scrollBehavior, withViewTransition } from './view-transition'

function setup(reduced = false) {
  const start = vi.fn((update: () => void) => void update())
  Object.defineProperty(document, 'startViewTransition', { configurable: true, value: start })
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduced && query.includes('prefers-reduced-motion'), media: query }))
  return start
}

afterEach(() => {
  Reflect.deleteProperty(document, 'startViewTransition')
  vi.unstubAllGlobals()
  document.dispatchEvent(new Event('pointerdown'))
})

describe('withViewTransition', () => {
  it('runs the update inside a view transition after a pointer', () => {
    const start = setup()
    const update = vi.fn()
    document.dispatchEvent(new Event('pointerdown'))
    withViewTransition(update)
    expect(start).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('runs the update at once where the browser has no view transitions', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const update = vi.fn()
    withViewTransition(update)
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('does not animate for a person who asks for less motion', () => {
    const start = setup(true)
    const update = vi.fn()
    withViewTransition(update)
    expect(start).not.toHaveBeenCalled()
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('does not animate a change that follows a key', () => {
    const start = setup()
    const update = vi.fn()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }))
    withViewTransition(update)
    expect(start).not.toHaveBeenCalled()
    expect(update).toHaveBeenCalledTimes(1)
  })
})

describe('scrollBehavior', () => {
  it('scrolls smoothly, or at once for a person who asks for less motion', () => {
    setup()
    expect(scrollBehavior()).toBe('smooth')
    setup(true)
    expect(scrollBehavior()).toBe('auto')
  })
})
