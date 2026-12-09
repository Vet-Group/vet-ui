import { afterEach, describe, expect, it } from 'vitest'
import { displayStore, setStoreNames, STORE_TONE_COUNT, storeTone } from './store-color'

afterEach(() => setStoreNames({}))

const LIVE_STORES = ['braverica', 'bv', 'env', 'fgl', 'fs365', 'nhs', 'np', 'ul', 'uls', 'wns', 'yallmark']

describe('storeTone', () => {
  it('gives the 11 live stores 11 different tones', () => {
    expect(new Set(LIVE_STORES.map(storeTone)).size).toBe(LIVE_STORES.length)
  })

  it('keeps every tone inside the twelve of tokens.css', () => {
    for (const code of [...LIVE_STORES, 'NEWSTORE', 'x', 'A-1', 'cửa hàng']) {
      const tone = storeTone(code)
      expect(Number.isInteger(tone)).toBe(true)
      expect(tone).toBeGreaterThanOrEqual(1)
      expect(tone).toBeLessThanOrEqual(STORE_TONE_COUNT)
    }
  })

  it('is stable and ignores case and padding', () => {
    expect(storeTone('NewStore')).toBe(storeTone(' NEWSTORE '))
  })

  it('spreads codes that are not pinned over more than one tone', () => {
    const tones = new Set(['AAA', 'BBB', 'CCC', 'DDD', 'EEE', 'FFF'].map(storeTone))
    expect(tones.size).toBeGreaterThan(1)
  })
})

describe('displayStore', () => {
  it('upper-cases for display', () => {
    expect(displayStore('braverica')).toBe('BRAVERICA')
    expect(displayStore(' fs365 ')).toBe('FS365')
  })

  it('shows the display name of a store that has one, whatever the case of its code', () => {
    setStoreNames({ bv: 'EBV', NP: 'NPT' })

    expect(displayStore('bv')).toBe('EBV')
    expect(displayStore(' BV ')).toBe('EBV')
    expect(displayStore('np')).toBe('NPT')
    expect(displayStore('braverica')).toBe('BRAVERICA')
  })

  it('keeps the tone of a store that is given a name', () => {
    const before = LIVE_STORES.map(storeTone)
    setStoreNames({ bv: 'EBV', braverica: 'BRV', np: 'NPT', uls: 'USL', ul: 'ULG', fs365: 'FSH' })

    expect(LIVE_STORES.map(storeTone)).toEqual(before)
  })
})
