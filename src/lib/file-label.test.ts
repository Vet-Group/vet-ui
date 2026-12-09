import { describe, expect, it } from 'vitest'
import { fileLabel } from './file-label'

describe('fileLabel', () => {
  it('drops the query and keeps a short name as it is', () => {
    expect(fileLabel('front.png?v=1760078392')).toEqual({ short: 'front.png', full: 'front.png' })
  })

  it('says only where a NAS file stored under its hash came from', () => {
    const name = `nas-${'a1'.repeat(32)}.PNG`
    expect(fileLabel(name)).toEqual({ short: 'NAS · png', full: name })
  })

  it('cuts the middle of a name that holds a UUID to 28 characters, keeping the extension', () => {
    const name = '3-3_52311d85-d4a5-4965-a40d-1b193847c552.jpg?v=1791019391'
    const label = fileLabel(name)
    expect(label.full).toBe('3-3_52311d85-d4a5-4965-a40d-1b193847c552.jpg')
    expect(label.short).toHaveLength(28)
    expect(label.short.endsWith('.jpg')).toBe(true)
    expect(label.short).toContain('…')
    expect(label.short.startsWith('3-3_523')).toBe(true)
  })

  it('cuts a long plain name to 36 characters and leaves a name of 36 alone', () => {
    const long = 'TSHIRT-ENV-N101-NTXQ-BLACK_RED-FRONT-MOCKUP-5.jpg'
    const label = fileLabel(`${long}?v=1`)
    expect(label.short).toHaveLength(36)
    expect(label.short.endsWith('-5.jpg')).toBe(true)
    expect(label.full).toBe(long)
    const exact = `${'x'.repeat(32)}.jpg`
    expect(fileLabel(exact).short).toBe(exact)
  })
})
