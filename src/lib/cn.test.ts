import { describe, expect, it } from 'vitest'
import { cn } from './cn'

describe('cn', () => {
  it('keeps the size of a label beside its colour, and lets the later of two sizes win', () => {
    expect(cn('text-label', 'text-secondary')).toBe('text-label text-secondary')
    expect(cn('text-sm', 'text-label')).toBe('text-label')
  })
})
