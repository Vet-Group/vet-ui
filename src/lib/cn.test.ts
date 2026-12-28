// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cn } from './cn'

describe('cn', () => {
  afterEach(() => {
    delete document.documentElement.dataset.look
  })

  it('merges as before while the look is off, and keeps text-label beside a colour in the look "glass"', () => {
    expect(cn('text-label', 'text-secondary')).toBe('text-secondary')
    document.documentElement.dataset.look = 'glass'
    expect(cn('text-label', 'text-secondary')).toBe('text-label text-secondary')
  })
})
