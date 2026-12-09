import { describe, expect, it } from 'vitest'
import { hasFeature } from './features'
import type { Boot } from '../types/boot'

const boot = (features: string[]): Pick<Boot, 'user'> => ({
  user: { name: 'a@b', full_name: 'A', roles: [], is_system_user: true, may_open_desk: false, stores: [], all_stores: true, features, flags: {} },
})

describe('hasFeature', () => {
  it('is true only for a key boot sends', () => {
    expect(hasFeature(boot(['stock.page']), 'stock.page')).toBe(true)
    expect(hasFeature(boot(['stock.page']), 'stock.page.ask')).toBe(false)
    expect(hasFeature(boot([]), 'stock.page')).toBe(false)
  })

  it('is false before boot has loaded', () => {
    expect(hasFeature(null, 'stock.page')).toBe(false)
    expect(hasFeature(undefined, 'stock.page')).toBe(false)
  })
})
