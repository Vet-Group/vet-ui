import { AlertTriangle, CheckCircle2, Info, WifiOff } from 'lucide-react'
import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/cn'

const tones = { danger: AlertTriangle, warn: AlertTriangle, success: CheckCircle2, info: Info, offline: WifiOff } as const

export type NoticeTone = keyof typeof tones

/** Notice bar (`.vet-note`): a pale ground of its tone under near black words. Errors use role="alert" so a screen reader announces them. */
export function Notice({
  tone,
  title,
  children,
  action,
  className,
}: {
  tone: NoticeTone
  title: string
  children?: ReactNode
  action?: ReactNode
  className?: string
}) {
  const Icon = tones[tone]
  return (
    <div
      role={tone === 'danger' || tone === 'warn' ? 'alert' : 'status'}
      className={cn('flex flex-wrap gap-x-3 gap-y-2 vet-note px-3.5 py-2.5 text-sm', children ? 'items-start' : 'items-center', className)}
      data-tone={tone}
    >
      <Icon className="mt-1 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 basis-[200px] [overflow-wrap:anywhere]">
        <div className="font-semibold">{title}</div>
        {children ? <div className="mt-0.5 text-sm">{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}

const boxTones = { ok: 'success', warn: 'warn', err: 'danger', info: 'info', mute: undefined } as const

export type BoxTone = keyof typeof boxTones

/**
 * A short block of text in a tone, inside a card or a dialog: what a choice will do, why something cannot be done.
 * It announces nothing; a message a person must hear is a `Notice`.
 */
export function Box({ tone = 'mute', className, ...props }: HTMLAttributes<HTMLDivElement> & { tone?: BoxTone }) {
  return <div data-tone={boxTones[tone]} className={cn('vet-note px-3 py-2.5 text-sm [overflow-wrap:anywhere]', className)} {...props} />
}
