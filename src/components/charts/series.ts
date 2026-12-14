/**
 * The fill of a mark of series 1, 2 or 3 (tokens.css, `--vet-series-*`). Marks only: a label, a number or a legend's
 * text stays in the text colours, never in a series colour.
 */
export type Series = 1 | 2 | 3

export const SERIES_FILL: Record<Series, string> = {
  1: 'bg-series-1',
  2: 'bg-series-2',
  3: 'bg-series-3',
}

/** The share of `value` in `max` as a CSS percentage, at least `floor`% for a value above zero so it stays visible. */
export function share(value: number, max: number, floor = 0): string {
  if (max <= 0 || value <= 0) return '0%'
  return `${Math.max(floor, (value / max) * 100)}%`
}

const percent = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 })

/** `value` as a whole percentage of `total` ("12%"), "<1%" for a part too small to round to one, "" without a total. */
export function percentOf(value: number, total: number): string {
  if (total <= 0) return ''
  const part = (value / total) * 100
  return value > 0 && part < 0.5 ? '<1%' : `${percent.format(part)}%`
}
