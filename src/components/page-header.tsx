import { LayoutGrid } from 'lucide-react'
import type { ReactNode } from 'react'
import { isGlass, lookRules, type Mark } from '../lib/colours'
import { cn } from '../lib/cn'

/** The mark of a screen's title: the one the app gives the title, else the one of the address. */
export const titleMark = (title: string): Mark => lookRules().markOf?.(title) ?? lookRules().markOfPath?.(window.location.pathname) ?? {}

/** The small icon tile before a screen's title (the look "glass"); the `h1` around it carries the same `data-hue`. */
export function TitleMark({ mark }: { mark: Mark }) {
  const Icon = mark.icon ?? LayoutGrid
  return (
    <span aria-hidden data-mark="">
      <Icon className="size-5" />
    </span>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  const mark = isGlass() ? titleMark(title) : undefined
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 mobile:mb-2.5 mobile:gap-2">
      {/* On a phone the subtitle goes on the line of the title when it fits. */}
      <div className="min-w-0 mobile:flex mobile:flex-wrap mobile:items-baseline mobile:gap-x-2">
        <h1
          data-hue={mark ? (mark.series ?? 0) : undefined}
          style={{ fontSize: 'var(--vet-text-h1)' }}
          className="m-0 font-bold leading-tight text-heading"
        >
          {mark ? <TitleMark mark={mark} /> : null}
          {title}
        </h1>
        {subtitle ? <p className={cn('m-0 mt-1 text-sm [text-wrap:balance] mobile:mt-0 mobile:text-label', isGlass() ? 'text-fg' : 'text-secondary')}>{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}
