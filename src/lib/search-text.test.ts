import { describe, expect, it } from 'vitest'
import { foldText, matchesText } from './search-text'

describe('foldText', () => {
  it('drops the marks and the case, with đ as d, for marks in one letter or apart', () => {
    expect(foldText('Đồng hồ ÁO')).toBe('dong ho ao')
    expect(foldText('Đồng hồ ÁO'.normalize('NFD'))).toBe('dong ho ao')
  })

  it('gives as many characters as it takes', () => {
    for (const text of ['Nguyễn Thị Ưu', 'Áo 👕 cỡ L', 'İstanbul']) expect(foldText(text)).toHaveLength(text.normalize('NFC').length)
  })
})

describe('matchesText', () => {
  it('needs every word, in any order', () => {
    expect(matchesText('Áo thun cổ tròn', 'tron ao')).toBe(true)
    expect(matchesText('Áo thun cổ tròn', 'ao dai')).toBe(false)
    expect(matchesText('Áo thun', '  ')).toBe(true)
  })
})
