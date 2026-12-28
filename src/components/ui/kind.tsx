import { isGlass, kindSeries, platformSeries } from '../../lib/colours'

/** A platform, a product group or a similar kind: its word, and in the look "glass" a chip of one fixed colour. */
export function Kind({ value }: { value: string }) {
  if (!isGlass()) return <span>{value}</span>
  const series = platformSeries(value) ?? (/^Chưa/.test(value) ? undefined : kindSeries(value))
  return (
    <span data-kind="" data-series={series}>
      {value}
    </span>
  )
}
