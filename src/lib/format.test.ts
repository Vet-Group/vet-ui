import { describe, expect, it } from 'vitest'
import {
  addDays,
  formatCount,
  formatAge,
  formatClock,
  formatDate,
  formatHours,
  formatAmount,
  formatMoney,
  formatPercent,
  fromDatetimeLocal,
  hoursFrom,
  isFutureLocal,
  toDatetimeLocal,
  formatPlacedAt,
  formatPlacedAtShort,
  lateText,
  formatMoment,
  formatServerDatetime,
  formatUsd,
  formatVnd,
  greeting,
  impactPhrase,
  initials,
  parseServerDatetime,
  todayInUs,
  todayInVietnam,
} from './format'

describe('server datetimes are Vietnam time', () => {
  it('reads a naive Frappe datetime as UTC+7', () => {
    expect(parseServerDatetime('2026-10-01 18:57:01.116239').toISOString()).toBe('2026-10-01T11:57:01.116Z')
  })

  it('keeps an explicit offset', () => {
    expect(parseServerDatetime('2026-10-01T10:00:00Z').toISOString()).toBe('2026-10-01T10:00:00.000Z')
  })

  it('prints the day with its year, a 24 hour clock and says it is Vietnam time', () => {
    expect(formatServerDatetime('2026-10-05 14:30:00')).toBe('05/10/2026 14:30 giờ VN')
    expect(formatServerDatetime('2026-10-05 00:05:00')).toBe('05/10/2026 00:05 giờ VN')
  })
})

describe('formatMoment (TN-11.6)', () => {
  const NOW = new Date('2026-12-22T08:00:00Z') // 15:00 in Vietnam

  it('says how long ago within 24 hours', () => {
    expect(formatMoment('2026-12-22 14:59:40', NOW)).toBe('vừa xong')
    expect(formatMoment('2026-12-22 14:25:00', NOW)).toBe('35 phút trước')
    expect(formatMoment('2026-12-22 11:30:00', NOW)).toBe('3 giờ trước')
    expect(formatMoment('2026-12-21 15:01:00', NOW)).toBe('23 giờ trước')
  })

  it('writes the full moment from 24 hours on, and for anything still to come', () => {
    expect(formatMoment('2026-12-21 15:00:00', NOW)).toBe('21/12/2026 15:00')
    expect(formatMoment('2026-12-22 17:00:00', NOW)).toBe('22/12/2026 17:00')
  })
})

describe('formatPlacedAt', () => {
  it('shows the placed time in fixed GMT-8, crossing the day boundary', () => {
    expect(formatPlacedAt('2026-10-23 05:30:00')).toBe('22/10/2026 14:30 giờ US')
    expect(formatPlacedAt('2026-10-23 14:59:00')).toBe('22/10/2026 23:59 giờ US')
    expect(formatPlacedAt('2026-10-23 15:00:00')).toBe('23/10/2026 00:00 giờ US')
  })
})

describe('formatPlacedAtShort', () => {
  it('writes the same US time without the zone, for a column that names it once', () => {
    expect(formatPlacedAtShort('2026-10-23 05:30:00')).toBe('22/10/2026 14:30')
    expect(formatPlacedAtShort('2026-10-23 15:00:00')).toBe('23/10/2026 00:00')
  })
})

describe('lateText', () => {
  const NOW = new Date('2026-11-22T08:00:00Z') // 15:00 in Vietnam
  const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000 + 7 * 3_600_000).toISOString().slice(0, 19).replace('T', ' ')

  it('says how late an order is: minutes under an hour, hours under 96 hours, days from 96 hours', () => {
    expect(lateText(hoursAgo(0.5), NOW)).toBe('30 phút')
    expect(lateText(hoursAgo(5), NOW)).toBe('5 giờ')
    expect(lateText(hoursAgo(88), NOW)).toBe('88 giờ')
    expect(lateText(hoursAgo(95.9), NOW)).toBe('95 giờ')
    expect(lateText(hoursAgo(96), NOW)).toBe('4 ngày')
    expect(lateText(hoursAgo(17 * 24 + 5), NOW)).toBe('17 ngày')
  })

  it('says "còn …" by the same rule before the deadline', () => {
    expect(lateText(hoursAgo(-6), NOW)).toBe('còn 6 giờ')
    expect(lateText(hoursAgo(-0.25), NOW)).toBe('còn 15 phút')
    expect(lateText(hoursAgo(-120), NOW)).toBe('còn 5 ngày')
  })

  it('is empty for an order with every item sent, which has no deadline', () => {
    expect(lateText(null, NOW)).toBe('')
    expect(lateText(undefined, NOW)).toBe('')
    expect(lateText('', NOW)).toBe('')
  })
})

describe('dates and numbers', () => {
  it('formats a date without a time zone shift', () => {
    expect(formatDate('2026-09-28')).toBe('28/09/2026')
    expect(formatDate('2026-09-28 23:59:59')).toBe('28/09/2026')
  })

  it('adds days across month ends', () => {
    expect(addDays('2026-10-01', -1)).toBe('2026-09-30')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('takes today in Vietnam, whatever the device zone', () => {
    // 20:00 UTC on 30/09 is already 03:00 on 01/10 in Vietnam.
    expect(todayInVietnam(new Date('2026-09-30T20:00:00Z'))).toBe('2026-10-01')
  })

  it('takes today in US time, fixed GMT-8', () => {
    // 03:00 UTC on 05/11 is 10:00 on 05/11 in Vietnam but still 19:00 on 04/11 at GMT-8.
    expect(todayInUs(new Date('2026-11-05T03:00:00Z'))).toBe('2026-11-04')
  })

  it('shows USD with two decimals and vi-VN separators', () => {
    expect(formatUsd(1240)).toBe('$1,240.00')
    expect(formatUsd(12.5)).toBe('$12.50')
    expect(formatUsd(-1234.5)).toBe('-$1,234.50')
    expect(formatUsd(-0.001)).toBe('$0.00')
    expect(formatVnd(1234000.4)).toBe('1.234.000 ₫')
    expect(formatVnd(-0.2)).toBe('0 ₫')
    expect(formatAmount(1234.5)).toBe('1,234.50')
    expect(formatAmount(1234000, 'VND')).toBe('1.234.000')
  })

  it('says how many lines in how many orders (UX-05)', () => {
    expect(impactPhrase(2, 1)).toBe('2 mặt hàng trong 1 đơn')
    expect(impactPhrase(1200, 30)).toBe('1.200 mặt hàng trong 30 đơn')
  })

  it('marks a count that stopped at the server limit', () => {
    expect(formatCount(500, true)).toBe('500+')
    expect(formatCount(3, false)).toBe('3')
  })
})

describe('greeting and initials', () => {
  it('follows the hour in Vietnam', () => {
    expect(greeting(new Date('2026-10-01T01:00:00Z'))).toBe('Chào buổi sáng') // 08:00
    expect(greeting(new Date('2026-10-01T10:00:00Z'))).toBe('Chào buổi chiều') // 17:00
    expect(greeting(new Date('2026-10-01T14:00:00Z'))).toBe('Chào buổi tối') // 21:00
  })

  it('uses the first and last word of a name', () => {
    expect(initials('Nguyễn Văn Minh')).toBe('NM')
    expect(initials('lead')).toBe('L')
    expect(initials('  ')).toBe('?')
  })
})

describe('numbers of the Overview and Orders', () => {
  it('prints percentages and hours with one decimal in Vietnamese, and a dash for nothing', () => {
    expect(formatPercent(95.5)).toBe('95,5%')
    expect(formatPercent(100)).toBe('100%')
    expect(formatPercent(null)).toBe('—')
    expect(formatHours(2.5)).toBe('2,5 giờ')
    expect(formatHours(null)).toBe('—')
  })

  it('prints order money by its currency, and says so when nobody recorded one', () => {
    expect(formatMoney(88.87, 'USD')).toBe('$88.87')
    expect(formatMoney(8, null)).toBe('8,00 (chưa rõ loại tiền)')
    expect(formatMoney(1234.5, 'eur')).toBe('1.234,50 EUR')
    expect(formatMoney(25400, 'VND')).toBe('25.400 ₫')
  })

  it('says how long ago in minutes, hours, days, and never negative', () => {
    const now = new Date('2026-10-05T10:00:00+07:00')
    expect(formatAge('2026-10-05 09:25:00', now)).toBe('35 phút')
    expect(formatAge('2026-10-05 05:00:00', now)).toBe('5 giờ')
    expect(formatAge('2026-10-03 06:00:00', now)).toBe('2 ngày 4 giờ')
    expect(formatAge('2026-10-03 10:00:00', now)).toBe('2 ngày')
    expect(formatAge('2026-10-06 10:00:00', now)).toBe('0 phút')
  })

  it('prints the clock of Vietnam whatever the device zone', () => {
    expect(formatClock(new Date('2026-10-05T07:30:00Z'))).toBe('14:30')
  })
})

describe('due times of a hold are Vietnam time', () => {
  it('writes an instant as the value of a datetime-local input, and back as a server datetime', () => {
    const value = toDatetimeLocal(new Date('2026-10-05T07:30:00Z'))
    expect(value).toBe('2026-10-05T14:30')
    expect(fromDatetimeLocal(value)).toBe('2026-10-05 14:30:00')
  })

  it('refuses text that is not a date and time', () => {
    expect(fromDatetimeLocal('')).toBeNull()
    expect(fromDatetimeLocal('2026-10-05')).toBeNull()
    expect(fromDatetimeLocal('tomorrow')).toBeNull()
  })

  it('knows whether a due time is still ahead', () => {
    const now = new Date('2026-10-05T07:30:00Z')
    expect(isFutureLocal('2026-10-05T14:31', now)).toBe(true)
    expect(isFutureLocal('2026-10-05T14:30', now)).toBe(false)
    expect(isFutureLocal('', now)).toBe(false)
    expect(toDatetimeLocal(hoursFrom(now, 24))).toBe('2026-10-06T14:30')
  })
})
