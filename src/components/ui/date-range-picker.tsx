import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { addDays } from '../../lib/format'
import { Button } from './button'

/** A range of whole days, `YYYY-MM-DD`; an empty `from` and `to` is no range. */
export interface DayRange {
  from: string
  to: string
}

export interface DayRangePreset extends DayRange {
  label: string
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

const parts = (day: string) => day.split('-').map(Number) as [number, number, number]
/** `YYYY-MM` of a day, and the month `step` months away from it. */
const monthOf = (day: string) => day.slice(0, 7)
function shiftMonth(month: string, step: number): string {
  const [year, number] = parts(`${month}-01`)
  return new Date(Date.UTC(year, number - 1 + step, 1)).toISOString().slice(0, 7)
}
/** The days of `month` in weeks starting on Monday, `null` before the first day. */
function monthGrid(month: string): (string | null)[] {
  const [year, number] = parts(`${month}-01`)
  const lead = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate()
  return [...Array<null>(lead).fill(null), ...Array.from({ length }, (_, index) => addDays(`${month}-01`, index))]
}
/** How many days a range holds, both ends counted. */
export const daysIn = (from: string, to: string): number => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1
const spoken = (day: string) => {
  const [year, month, date] = parts(day)
  return `Ngày ${date} tháng ${month} năm ${year}`
}

/**
 * A range of whole days: presets on the left (a wrapping row of chips on a phone) and one month of days on the right,
 * weeks starting on Monday. A preset applies at once; days picked on the calendar apply with "Áp dụng" (one day picked
 * is that day alone). Days after `today` cannot be picked. `today` is passed in so the caller chooses the time zone.
 * With `maxDays`, a longer range is not applied (its preset and "Áp dụng" are off) and the limit is written beside "Áp
 * dụng".
 */
export function DateRangePicker({
  from,
  to,
  today,
  presets,
  onChange,
  note,
  maxDays,
}: DayRange & {
  today: string
  presets: DayRangePreset[]
  onChange: (range: DayRange) => void
  /** A line above the calendar, e.g. what the current filter holds when the days cannot show it. */
  note?: ReactNode
  /** The longest range that may be applied, in days; any length when not given. */
  maxDays?: number
}) {
  const [start, setStart] = useState(from || to)
  const [end, setEnd] = useState(from && to ? to : '')
  const [hover, setHover] = useState('')
  const [month, setMonth] = useState(monthOf(to || from || today))
  const last = end || (start && hover && hover > start ? hover : start)
  const tooLong = (range: DayRange) => maxDays !== undefined && daysIn(range.from, range.to) > maxDays
  const picked = { from: start, to: end || start }
  const pick = (day: string) => {
    if (!start || end) {
      setStart(day)
      setEnd('')
    } else if (day < start) {
      setEnd(start)
      setStart(day)
    } else {
      setEnd(day)
    }
  }
  return (
    <div className="flex min-w-0 text-sm mobile:flex-col">
      <div
        role="group"
        aria-label="Chọn nhanh"
        className="flex w-[148px] shrink-0 flex-col gap-0.5 p-2 mobile:w-full mobile:flex-row mobile:flex-wrap mobile:gap-1.5 mobile:p-3"
      >
        {presets.map((preset) => {
          const on = preset.from === from && preset.to === to
          return (
            <button
              key={preset.label}
              type="button"
              aria-pressed={on}
              disabled={tooLong(preset)}
              onClick={() => onChange({ from: preset.from, to: preset.to })}
              className={cn(
                'vet-float-row flex min-h-8 items-center justify-between gap-2 px-3 text-left text-fg disabled:cursor-not-allowed disabled:text-secondary',
                'mobile:min-h-11',
                on && 'bg-navy-100 font-semibold text-heading',
              )}
            >
              {preset.label}
              {on ? <Check className="size-4 shrink-0" aria-hidden /> : null}
            </button>
          )
        })}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-col gap-2 p-3">
          {note ? <p className="m-0 text-sm text-fg">{note}</p> : null}
          <div className="flex items-center justify-between gap-2">
            <Button size="icon" variant="ghost" aria-label="Xem tháng trước" onClick={() => setMonth(shiftMonth(month, -1))}>
              <ChevronLeft className="size-4" aria-hidden />
            </Button>
            <span aria-live="polite" className="font-semibold">
              Tháng {Number(month.slice(5, 7))}/{month.slice(0, 4)}
            </span>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Xem tháng sau"
              disabled={month >= monthOf(today)}
              onClick={() => setMonth(shiftMonth(month, 1))}
            >
              <ChevronRight className="size-4" aria-hidden />
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-y-0.5 text-center" onMouseLeave={() => setHover('')}>
            {WEEKDAYS.map((weekday) => (
              <span key={weekday} aria-hidden className="py-1 text-xs font-medium text-secondary">
                {weekday}
              </span>
            ))}
            {monthGrid(month).map((day, index) => {
              if (!day) return <span key={`lead-${index}`} aria-hidden />
              const edge = day === start || day === last
              const inside = start !== '' && day > start && day < last
              return (
                <button
                  key={day}
                  type="button"
                  aria-label={spoken(day)}
                  aria-pressed={edge}
                  aria-current={day === today ? 'date' : undefined}
                  disabled={day > today}
                  onClick={() => pick(day)}
                  onMouseEnter={() => setHover(day)}
                  className={cn(
                    'h-9 min-w-9 tabular-nums mobile:h-11',
                    'disabled:cursor-not-allowed disabled:text-secondary',
                    edge ? 'btn btn-lead' : inside ? 'bg-navy-100 text-heading' : 'vet-float-row',
                    day === today && !edge && 'font-semibold text-link underline underline-offset-4',
                  )}
                >
                  {Number(day.slice(8, 10))}
                </button>
              )
            })}
          </div>
        </div>
        <div className="mt-auto flex items-center justify-end gap-2 px-3 pt-1 pb-3">
          {maxDays !== undefined ? (
            <span className={cn('mr-auto text-sm', start && tooLong(picked) ? 'text-danger' : 'text-fg')}>{`Tối đa ${maxDays} ngày`}</span>
          ) : null}
          <Button size="sm" variant="ghost" onClick={() => onChange({ from: '', to: '' })}>
            Xoá
          </Button>
          <Button size="sm" variant="lead" disabled={!start || tooLong(picked)} onClick={() => onChange(picked)}>
            Áp dụng
          </Button>
        </div>
      </div>
    </div>
  )
}
