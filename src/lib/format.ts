/** Vietnamese presentation helpers (UX-07): vi-VN numbers, Asia/Ho_Chi_Minh time, money the way design principles V5 write it (TN-11). */

export const TIME_ZONE = 'Asia/Ho_Chi_Minh'
const VN_OFFSET = '+07:00'

const number = new Intl.NumberFormat('vi-VN')
// signDisplay: an amount that rounds to 0 is "0.00", never "-0.00".
const cents = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'negative' })
const dong = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0, signDisplay: 'negative' })

export const formatNumber = (value: number): string => number.format(value)
/** "1.234.000 ₫": a whole number of dong (TN-11.2). */
export const formatVnd = (value: number): string => `${dong.format(value)} ₫`
/** "$1,234.50", a minus before the sign: "-$12.00" (TN-11.1). */
export const formatUsd = (value: number): string => `$${cents.format(value)}`.replace('$-', '-$')
/** An amount with no currency beside it, for a table whose head names the currency once: "1,234.50", dong "1.234.000". */
export const formatAmount = (value: number, currency: string | null = 'USD'): string =>
  ((currency || 'USD').toUpperCase() === 'VND' ? dong : cents).format(value)

/** Frappe sends datetimes as naive strings in the site time zone, which is Asia/Ho_Chi_Minh. */
export function parseServerDatetime(value: string): Date {
  const iso = value.includes('T') ? value : value.replace(' ', 'T')
  return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}${VN_OFFSET}`)
}

const dateTimeWithYear = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** "05/10/2026 14:30 giờ VN": a day with its year and a 24 hour clock, and the zone it is in. */
export const formatServerDatetime = (value: string): string => `${formatServerDayTime(value)} giờ VN`

/** "05/10/2026 14:30" in Vietnam time, under a heading that names the zone. */
export function formatServerDayTime(value: string): string {
  const parts = dateTimeWithYear.formatToParts(parseServerDatetime(value))
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${part('day')}/${part('month')}/${part('year')} ${part('hour')}:${part('minute')}`
}

/**
 * A moment as a person reads it (TN-11.6): "vừa xong", "35 phút trước", "3 giờ trước" within the last 24 hours, else
 * "05/10/2026 14:30"; a moment ahead (a deadline) is always written in full. Put the full moment in a `title` beside it.
 */
export function formatMoment(value: string, now: Date = new Date()): string {
  const minutes = Math.floor((now.getTime() - parseServerDatetime(value).getTime()) / 60_000)
  if (minutes < 0 || minutes >= 24 * 60 || Number.isNaN(minutes)) return formatServerDayTime(value)
  if (minutes < 1) return 'vừa xong'
  return minutes < 60 ? `${minutes} phút trước` : `${Math.floor(minutes / 60)} giờ trước`
}

/** Ngày đặt của đơn hiển thị theo giờ US cố định GMT-8 (IANA `Etc/GMT+8` đảo dấu, không theo DST). */
export const US_TIME_ZONE = 'Etc/GMT+8'

const usDateTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: US_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** "22/10/2026 15:30 giờ US" from a server datetime (site time, +07:00). */
export function formatPlacedAt(value: string): string {
  return `${formatPlacedAtShort(value)} giờ US`
}

/** "22/10/2026 15:30" in US time, for a cell under a heading that names the zone once. */
export function formatPlacedAtShort(value: string): string {
  const part = (type: string) => usDateTime.formatToParts(parseServerDatetime(value)).find((p) => p.type === type)?.value ?? ''
  return `${part('day')}/${part('month')}/${part('year')} ${part('hour')}:${part('minute')}`
}

/** A span of time as the list says it: under an hour in minutes, under 96 hours in hours, else in days (rounded down). */
function spanText(minutes: number): string {
  if (minutes < 60) return `${minutes} phút`
  const hours = Math.floor(minutes / 60)
  return hours < 96 ? `${hours} giờ` : `${Math.floor(hours / 24)} ngày`
}

/**
 * How late an order is against its processing deadline on the viewer's clock: "30 phút", "88 giờ", "17 ngày" once past,
 * "còn 6 giờ" before. Empty when the order has no deadline (every item sent, or an order from before the clock).
 */
export function lateText(due: string | null | undefined, now: Date = new Date()): string {
  if (!due) return ''
  const past = (now.getTime() - parseServerDatetime(due).getTime()) / 60_000
  return past >= 0 ? spanText(Math.floor(past)) : `còn ${spanText(Math.floor(-past))}`
}

/** How long ago `since` was on the viewer's clock, as the list says a span: "30 phút", "17 giờ", "5 ngày". Empty without it. */
export function sinceText(since: string | null | undefined, now: Date = new Date()): string {
  if (!since) return ''
  return spanText(Math.max(0, Math.floor((now.getTime() - parseServerDatetime(since).getTime()) / 60_000)))
}

/** "dd/MM/yyyy" from a YYYY-MM-DD date, without going through a time zone. */
export function formatDate(value: string): string {
  const [year, month, day] = value.slice(0, 10).split('-')
  return year && month && day ? `${day}/${month}/${year}` : value
}

const dayIn = (timeZone: string, now: Date): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)

/** Today as YYYY-MM-DD in Vietnam, whatever the device's own zone. */
export const todayInVietnam = (now: Date = new Date()): string => dayIn(TIME_ZONE, now)

/** Today as YYYY-MM-DD in US time (fixed GMT-8), the day the Orders tab counts a placed order in. */
export const todayInUs = (now: Date = new Date()): string => dayIn(US_TIME_ZONE, now)

/** YYYY-MM-DD plus `days`, calendar arithmetic only (no time zone involved). */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const shifted = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, (day ?? 1) + days))
  return shifted.toISOString().slice(0, 10)
}

export function greeting(now: Date = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', hourCycle: 'h23' }).format(now),
  )
  if (hour < 11) return 'Chào buổi sáng'
  if (hour < 14) return 'Chào buổi trưa'
  if (hour < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

const dayLabel = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TIME_ZONE,
  weekday: 'long',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

export const formatToday = (now: Date = new Date()): string => `${dayLabel.format(now)} · giờ VN`

/** UX-05: what a bulk action touches, said before it runs and after. "2 mặt hàng trong 1 đơn". */
export const impactPhrase = (lines: number, orders: number): string =>
  `${formatNumber(lines)} mặt hàng trong ${formatNumber(orders)} đơn`

/** "5+" when the server stopped counting at its limit. */
export const formatCount = (value: number, capped: boolean): string =>
  capped ? `${formatNumber(value)}+` : formatNumber(value)

/** Initials for the avatar: the last two words of a Vietnamese name read "family given". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  const picked = words.length === 1 ? [words[0]] : [words[0], words[words.length - 1]]
  return picked
    .map((word) => (word ?? '').charAt(0).toUpperCase())
    .join('')
}

const oneDecimal = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: 1 })

/** "95,5%" for a percentage the server rounded to one decimal; a dash when there was nothing to measure. */
export const formatPercent = (value: number | null): string => (value === null ? '—' : `${oneDecimal.format(value)}%`)

/** "2,5 giờ" for hours the server rounded to one decimal; a dash when there is no value. */
export const formatHours = (value: number | null): string => (value === null ? '—' : `${oneDecimal.format(value)} giờ`)

const decimals = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'negative' })

/**
 * Money of an order, in the currency of its channel. An amount with no currency code is shown as such: it is not
 * guessed to be dollars.
 */
export function formatMoney(value: number, currency: string | null): string {
  if (!currency) return `${decimals.format(value)} (chưa rõ loại tiền)`
  const code = currency.toUpperCase()
  if (code === 'USD') return formatUsd(value)
  return code === 'VND' ? formatVnd(value) : `${decimals.format(value)} ${code}`
}

/** How long ago a server datetime was: "35 phút", "5 giờ", "2 ngày 4 giờ". Never negative. */
export function formatAge(since: string, now: Date = new Date()): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - parseServerDatetime(since).getTime()) / 60_000))
  if (minutes < 60) return `${minutes} phút`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} giờ`
  const days = Math.floor(hours / 24)
  return hours % 24 === 0 ? `${days} ngày` : `${days} ngày ${hours % 24} giờ`
}

/** "14:32" in Vietnam time, for "cập nhật lúc". */
export const formatClock = (value: Date): string =>
  new Intl.DateTimeFormat('vi-VN', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(value)

/** Vietnam wall-clock parts of an instant, whatever the device's own zone. */
function vietnamParts(instant: Date): Record<string, string> {
  return Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(instant)
      .map((part) => [part.type, part.value]),
  )
}

/** Value of a `datetime-local` input showing `instant` as Vietnam time ("2026-10-05T14:30"). */
export function toDatetimeLocal(instant: Date): string {
  const p = vietnamParts(instant)
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}

/** Server datetime ("2026-10-05 14:30:00") from a `datetime-local` value, read as Vietnam time; null when it is not a date and time. */
export function fromDatetimeLocal(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value)
  return match ? `${match[1]}-${match[2]}-${match[3]} ${match[4]}:${match[5]}:00` : null
}

/** Whether a `datetime-local` value, read as Vietnam time, lies after `now`. */
export const isFutureLocal = (value: string, now: Date = new Date()): boolean => {
  const server = fromDatetimeLocal(value)
  return server !== null && parseServerDatetime(server).getTime() > now.getTime()
}

/** `instant` moved forward by whole hours, for the default of a due time. */
export const hoursFrom = (instant: Date, hours: number): Date => new Date(instant.getTime() + hours * 3_600_000)

/**
 * An order as a person finds it: the ERP code, then the number the channel gave it ("VO-00210 · VT1001"; a Manual order
 * has the name it was entered with). Just the code when the channel's number is missing or the same.
 */
export const orderLabel = (order: string, channelName?: string | null): string =>
  channelName && channelName !== order ? `${order} · ${channelName}` : order

/** What a person looks for on a supplier's site or in a parcel: SKU, colour and size, quantity. */
export interface ItemRef {
  sku?: string | null
  title?: string | null
  /** The variant options as "Black / M". */
  options?: string | null
  quantity?: number | null
}

/** "TEE-A · Black / M · SL 2": the SKU (else the title, else `fallback`), the options and the quantity, each when known. */
export const itemLabel = (item: ItemRef, fallback = ''): string =>
  [item.sku || item.title || fallback, item.options, item.quantity !== null && item.quantity !== undefined ? `SL ${item.quantity}` : '']
    .filter(Boolean)
    .join(' · ')
