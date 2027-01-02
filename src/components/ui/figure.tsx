import { AlertCircle, Clock, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '../../lib/cn'

const LEVELS = { act: AlertCircle, miss: Clock } as const

/**
 * A number of the screen (`.vet-figure`): its label, the number with its unit, and a line on what it means. `act` is late or
 * stopped (red), `miss` waits (amber); each has a sign too, so that it is not told by its colour alone. Nothing to do has no level.
 */
export function Figure({
  label,
  value,
  unit,
  hint,
  icon: Icon,
  tone,
  to,
  href,
  className,
}: {
  label: string
  value: string
  unit?: string
  hint?: string
  icon?: LucideIcon
  tone?: 'act' | 'miss'
  /** The list behind the number. */
  to?: string
  /** The same outside the app. */
  href?: string
  className?: string
}) {
  const Level = tone ? LEVELS[tone] : null
  const classes = cn('vet-card vet-figure flex min-w-0 flex-col gap-1 px-4 py-3.5 text-left', className)
  const body = (
    <>
      <span className="flex items-start gap-2 text-label font-semibold text-secondary">
        {Icon ? <Icon className="mt-0.5 size-4 shrink-0" aria-hidden /> : null}
        <span className="min-w-0 flex-1">{label}</span>
        {Level ? <Level className="size-5 shrink-0" aria-hidden /> : null}
      </span>
      <span className="flex flex-wrap items-baseline gap-x-1.5">
        <span data-figure-value="">{value}</span>
        {unit ? <span className="text-label text-secondary">{unit}</span> : null}
      </span>
      {hint ? <span className="text-label text-fg">{hint}</span> : null}
    </>
  )
  if (href) {
    return (
      <a href={href} data-tone={tone} className={classes}>
        {body}
      </a>
    )
  }
  return to ? (
    <Link to={to} data-tone={tone} className={classes}>
      {body}
    </Link>
  ) : (
    <div data-tone={tone} className={classes}>
      {body}
    </div>
  )
}
