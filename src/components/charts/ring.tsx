import { useState, type MouseEvent, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'
import { Press } from '../ui/press'
import { percentOf } from './series'
import './ring.css'

/** One colour as the fill of a swatch and as the line of a ring. */
export interface Paint {
  fill: string
  stroke: string
}

/** Five chart colours for the parts of a ring that have none of their own, in the order of the ring. In this order neighbours, and the last beside the first, stay apart for colour-blind readers on a light and a dark card with any number of parts. Never red: red is late. */
export const RING_PAINTS: readonly Paint[] = [
  { fill: 'bg-chart-2', stroke: 'stroke-chart-2' },
  { fill: 'bg-chart-1', stroke: 'stroke-chart-1' },
  { fill: 'bg-chart-5', stroke: 'stroke-chart-5' },
  { fill: 'bg-chart-6', stroke: 'stroke-chart-6' },
  { fill: 'bg-chart-4', stroke: 'stroke-chart-4' },
]
/** The one part that is itself late or stops an order. */
export const LATE_PAINT: Paint = { fill: 'rc-late-fill', stroke: 'rc-late-line' }
/** Four classes of one measure, from little to much: one hue from pale to strong, never the colours of kinds. */
export const STEP_PAINTS: readonly Paint[] = [1, 2, 3, 4].map((step) => ({ fill: `rc-step rc-step-${step}`, stroke: `rc-step-${step}` }))
/** The part "Khác". */
export const REST_PAINT: Paint = { fill: 'bg-chart-other', stroke: 'stroke-chart-other' }

export interface RingPart {
  key: string
  label: string
  value: number
  paint: Paint
  /** The list whose numbers add up to the part. */
  to?: string
  /** How many of it are late, drawn as a red edge over the part, and the list of those. */
  late?: { value: number; to: string }
  /** What a pointer on the row says beside its name, such as the code of a reason. */
  title?: string
  /** Small words after the name. */
  note?: string
  /** What a part "Khác" is made of: the row opens to them in place. */
  rest?: readonly RingPart[]
}

/** A part before it has its colour. */
export type RingInput = Omit<RingPart, 'paint' | 'rest'> & {
  /** One of the five colours, kept by the same thing in every ring; when parts have theirs, one without goes to "Khác". */
  colour?: 1 | 2 | 3 | 4 | 5
}

/** PARTS in their order, each in the next colour of `RING_PAINTS`; past MOST the others are one part "Khác" that lists them. */
export function ringParts(parts: readonly RingInput[], most = RING_PAINTS.length): RingPart[] {
  const known = parts.filter((part) => part.value > 0)
  const fixed = known.some((part) => part.colour)
  const named = fixed ? known.filter((part) => part.colour) : known.slice(0, most)
  const shown: RingPart[] = named.map(({ colour, ...part }, index) => ({ ...part, paint: RING_PAINTS[(colour ? colour - 1 : index) % RING_PAINTS.length]! }))
  const rest = known.filter((part) => !named.includes(part)).map((part) => ({ ...part, paint: REST_PAINT }))
  if (!rest.length) return shown
  // one left over is not folded: it says its own name
  return [...shown, rest.length === 1 ? rest[0]! : { key: 'rest', label: 'Khác', value: rest.reduce((sum, part) => sum + part.value, 0), paint: REST_PAINT, rest }]
}

const arc = (length: number, start: number) => ({ cx: 60, cy: 60, pathLength: 100, strokeDasharray: `${Math.max(0.6, length)} 100`, strokeDashoffset: -start })

/**
 * The ring of an overview: what a whole is made of, each part and each row opening the list it counts. The part pointed at
 * (or whose row has the focus) is named in the middle; a finger names it with the first tap and opens it with the second.
 * EMPTY is what the card says instead when there is nothing to count.
 */
export function RingChart({
  label,
  parts,
  middle,
  empty,
  large = false,
  alarm = false,
  format = formatNumber,
}: {
  label: string
  parts: readonly RingPart[]
  /** What the total in the middle counts. */
  middle: string
  empty: string
  large?: boolean
  /** The total is itself late work: its number is red. */
  alarm?: boolean
  format?: (value: number) => string
}) {
  const [on, setOn] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const shown = parts.filter((part) => part.value > 0)
  const total = shown.reduce((sum, part) => sum + part.value, 0)
  if (!total) return <p className="m-0 py-3 text-label text-muted">{empty}</p>
  const late = shown.some((part) => part.late?.value)
  const chosen = shown.find((part) => part.key === on)
  const gap = shown.length > 1 ? 0.9 : 0
  const number = format(chosen?.value ?? total)
  const starts = shown.map((_, index) => shown.slice(0, index).reduce((sum, part) => sum + (part.value / total) * 100, 0))
  const point = (key: string | null) => (event: PointerEvent) => {
    if (event.pointerType !== 'touch') setOn(key)
  }
  const tap = (part: RingPart) => (event: MouseEvent) => {
    const first = (event.nativeEvent as globalThis.PointerEvent).pointerType === 'touch' && on !== part.key
    if (first) setOn(part.key)
    if (first || part.rest) event.preventDefault()
    if (!first && part.rest) setOpen((current) => !current)
  }
  const row = (part: RingPart, inner = false) => (
    <li key={part.key} className={cn('rc-row', inner && 'rc-inner', !inner && part.key === on && 'rc-on')} onPointerEnter={inner ? undefined : point(part.key)} onFocus={inner ? undefined : () => setOn(part.key)} onBlur={inner ? undefined : () => setOn(null)}>
      {inner ? <span /> : <span aria-hidden className={cn('rc-dot', part.paint.fill)} />}
      <span className="rc-name" title={part.title}>
        {part.rest ? (
          <Press aria-expanded={open} onClick={() => setOpen((current) => !current)}>
            {part.label} ({part.rest.length}) <ChevronDown aria-hidden size={14} />
          </Press>
        ) : part.to ? (
          <Link to={part.to}>{part.label}</Link>
        ) : (
          part.label
        )}
        {part.note ? <small> {part.note}</small> : null}
      </span>
      {late ? part.late?.value ? <Link to={part.late.to} className="rc-late">{formatNumber(part.late.value)} trễ</Link> : <span /> : null}
      <b>{format(part.value)}</b>
      <span className="rc-share">{percentOf(part.value, total)}</span>
    </li>
  )
  return (
    <figure aria-label={label} className={cn('rc', large && 'rc-large', late && 'rc-has-late', format(total).length > 7 && 'rc-amounts')} onPointerLeave={point(null)}>
      <div aria-hidden className="rc-face">
        <svg viewBox="0 0 120 120">
          {shown.map((part, index) => {
            const length = (part.value / total) * 100 - gap
            const slice = <circle {...arc(length, starts[index]!)} r={late ? 43 : 44} strokeWidth={15} className={cn('rc-slice', part.paint.stroke, chosen && part !== chosen && 'rc-dim')} />
            const events = { tabIndex: -1, 'data-part': part.key, onPointerEnter: point(part.key), onClick: tap(part) }
            return (
              <g key={part.key}>
                {part.to ? <Link to={part.to} {...events}>{slice}</Link> : part.rest ? <a href="#rest" {...events}>{slice}</a> : <g {...events}>{slice}</g>}
                {part.late?.value ? <circle {...arc(length * Math.min(1, part.late.value / part.value), starts[index]!)} r={54.4} strokeWidth={3.6} className="rc-edge" /> : null}
              </g>
            )
          })}
        </svg>
        <span className="rc-middle">
          <b className={cn(alarm && 'text-danger-strong', number.length > 9 ? 'rc-longer' : number.length > 7 && 'rc-long')}>{number}</b>
          <span>{chosen ? `${chosen.label}, ${percentOf(chosen.value, total)}` : middle}</span>
        </span>
      </div>
      <ul className={cn('rc-rows', open && 'rc-open')}>
        {shown.map((part) => row(part))}
        {open ? shown.flatMap((part) => part.rest ?? []).map((part) => row(part, true)) : null}
      </ul>
    </figure>
  )
}
