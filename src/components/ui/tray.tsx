import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** The tray under a few choices that stand side by side; it scrolls sideways when they do not fit. */
export const trayClass = 'vet-tray inline-flex w-fit max-w-full overflow-x-auto'

/** One choice of a tray. The element says whether it is in view: `aria-pressed`, `aria-checked` or `aria-current`; `on` is for a label, which cannot. */
export function trayItemClass(on?: boolean, className?: string): string {
  return cn('vet-tray-item inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap px-2.5 text-label mobile:px-2 transition-colors hover:no-underline disabled:cursor-not-allowed disabled:opacity-60', on && 'vet-tray-on', className)
}

export interface TrayOption<K extends string | number> {
  key: K
  label: ReactNode
  /** Its name for a screen reader, where `label` is a sign. */
  name?: string
}

/**
 * The views of one part of a screen: the same rows as a list or a report, as pictures or a table. Exactly one is in view. The
 * parts of a screen are tabs (`Tabs`); what narrows the rows is a chip (`chipClass`).
 */
export function Tray<K extends string | number>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  /** Name of the group for a screen reader. */
  label: string
  options: readonly TrayOption<K>[]
  value: K
  onChange: (key: K) => void
  className?: string
}) {
  return (
    <div role="group" aria-label={label} className={cn(trayClass, className)}>
      {options.map((option) => (
        <button key={option.key} type="button" aria-pressed={option.key === value} aria-label={option.name} onClick={() => onChange(option.key)} className={trayItemClass()}>
          {option.label}
        </button>
      ))}
    </div>
  )
}
