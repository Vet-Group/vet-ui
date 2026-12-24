import type { ReactNode } from 'react'
import { FieldRow } from './field-row'

/** A piece of a value; `highlight` marks a piece that differs from the other side ("L" in "Sand / L"). */
export interface ValuePart {
  text: string
  highlight: boolean
}

type Parts = { parts: ValuePart[]; separator?: string }

/** A value shown whole, or in parts of which only the highlighted ones differ. */
export type FieldValue = ReactNode | Parts

/**
 * One field of a change block. `changed` reads old → new, with an optional note after it ("tăng 3"); `kept` shows the
 * value once with "giữ nguyên"; `unknown-before` shows the value once as it is, when the old one is not known. `lead`
 * stands above the label at the start of the row (the picture of a code); without it the label stands alone.
 */
export type ChangeField = { field: string; label: string; value: FieldValue; lead?: ReactNode } & (
  | { state: 'changed'; before: FieldValue; note?: string }
  | { state: 'kept' }
  | { state: 'unknown-before' }
)

const isParts = (value: FieldValue): value is Parts => typeof value === 'object' && value !== null && 'parts' in value

const OLD = 'text-secondary'
const NEW = 'font-semibold text-heading'

/** A value as plain text: its parts joined, nothing marked. */
function Plain({ value }: { value: FieldValue }) {
  return isParts(value) ? value.parts.map((part) => part.text).join(value.separator ?? ' / ') : value
}

/** One side of a change: struck through and muted when old, bold when new; in parts, only the highlighted ones. */
function Side({ value, old }: { value: FieldValue; old: boolean }) {
  const Marked = old ? 'del' : 'strong'
  const marked = old ? OLD : NEW
  if (!isParts(value)) return <Marked className={marked}>{value}</Marked>
  return (
    <span>
      {value.parts.map((part, index) => (
        <span key={`${index}-${part.text}`}>
          {index > 0 ? (value.separator ?? ' / ') : ''}
          {part.highlight ? (
            <Marked data-diff className={marked}>
              {part.text}
            </Marked>
          ) : (
            <span className="text-secondary">{part.text}</span>
          )}
        </span>
      ))}
    </span>
  )
}

function Kept({ children }: { children: ReactNode }) {
  return (
    <span className="text-secondary [overflow-wrap:anywhere]">
      {children} <span className="text-xs leading-4">· giữ nguyên</span>
    </span>
  )
}

/**
 * Old value → new value at one size: the old one struck through and muted, the new one bold. "Trước" and "Sau" are read
 * out to a screen reader only, so the eye meets the two values side by side.
 */
function Change({ before, after, note }: { before: FieldValue; after: FieldValue; note?: string }) {
  return (
    <span className="[overflow-wrap:anywhere]">
      <span className="sr-only">Trước </span>
      <Side value={before} old />
      <span aria-hidden="true" className="mx-1.5 text-secondary">
        →
      </span>
      <span className="sr-only">Sau </span>
      <Side value={after} old={false} />
      {note ? <span className="ml-1.5 text-xs leading-4 font-medium">· {note}</span> : null}
    </span>
  )
}

function Value({ entry }: { entry: ChangeField }) {
  if (entry.state === 'changed') return <Change before={entry.before} after={entry.value} note={entry.note} />
  if (entry.state === 'kept') {
    return (
      <Kept>
        <Plain value={entry.value} />
      </Kept>
    )
  }
  return (
    <span className="[overflow-wrap:anywhere]">
      <span className="sr-only">Sau </span>
      <Plain value={entry.value} />
    </span>
  )
}

/**
 * A titled list of fields before and after a change. What changes is tinted and reads old → new; what stays shows once,
 * muted, with "giữ nguyên". Strike, arrow and words carry the meaning, not the colour alone.
 */
export function ChangeBlock({ title, fields }: { title: string; fields: ChangeField[] }) {
  return (
    <section aria-label={title} className="flex flex-col gap-1">
      <h3 className="m-0 text-xs font-semibold uppercase tracking-[0.06em] text-secondary">{title}</h3>
      {fields.map((entry) => (
        <FieldRow
          key={entry.field}
          data-field={entry.field}
          data-changed={entry.state === 'changed'}
          label={
            entry.lead ? (
              <span className="flex flex-col items-start gap-1">
                {entry.lead}
                <span className="[overflow-wrap:anywhere]">{entry.label}</span>
              </span>
            ) : (
              entry.label
            )
          }
          tone={entry.state === 'changed' ? 'warn' : 'none'}
          valueClassName="flex flex-col gap-0.5"
        >
          <Value entry={entry} />
        </FieldRow>
      ))}
    </section>
  )
}
