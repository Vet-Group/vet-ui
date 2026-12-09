import { describe, expect, it } from 'vitest'
import { initials, personTone } from './person-color'

describe('personTone', () => {
  it('gives the same tone to the same account whatever the case or spaces, within 1 to 36', () => {
    expect(personTone('An.Nguyen@Example.test')).toBe(personTone(' an.nguyen@example.test '))
    for (const email of ['a@x.test', 'b@x.test', 'c@x.test', 'd@x.test']) {
      expect(personTone(email)).toBeGreaterThanOrEqual(1)
      expect(personTone(email)).toBeLessThanOrEqual(36)
    }
  })

  it('spreads different accounts over more than one tone', () => {
    const hues = new Set(Array.from({ length: 30 }, (_, i) => personTone(`user${i}@x.test`)))
    expect(hues.size).toBeGreaterThan(8)
  })
})

describe('initials', () => {
  it('takes the first letter of the first and the last word, in capitals', () => {
    expect(initials('Duy Thong Pham')).toBe('DP')
    expect(initials('phuong hoang thi')).toBe('PT')
    expect(initials('Đỗ An')).toBe('ĐA')
  })

  it('handles one word and empty names', () => {
    expect(initials('Admin')).toBe('A')
    expect(initials('   ')).toBe('?')
  })
})
