import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'
import { SERIES_FILL, type Series } from './series'

export interface Segment {
  key: string
  label: string
  value: number
  series: Series
}

/**
 * One bar split into its parts, each as wide as its share of the whole, one axis. The bar is an image whose
 * `label` says every part in words; each part names itself in its title. A part of zero draws nothing.
 */
export function StackedBar({ label, segments, unit }: { label: string; segments: Segment[]; unit: string }) {
  return (
    <div role="img" aria-label={label} className="flex h-[22px] gap-0.5">
      {segments
        .filter((segment) => segment.value > 0)
        .map((segment) => (
          <span
            key={segment.key}
            title={`${segment.label}: ${formatNumber(segment.value)} ${unit}`}
            className={cn('min-w-1 rounded-[4px]', SERIES_FILL[segment.series])}
            style={{ flexGrow: segment.value, flexBasis: 0 }}
          />
        ))}
    </div>
  )
}

/** What each colour of a chart stands for; the text stays in the text colour, only the swatch takes the series. */
export function ChartLegend({ items }: { items: { label: string; series: Series }[] }) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1.5 p-0 text-[12.5px] text-fg-2">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span aria-hidden className={cn('inline-block size-2.5 rounded-[3px]', SERIES_FILL[item.series])} />
          {item.label}
        </li>
      ))}
    </ul>
  )
}
