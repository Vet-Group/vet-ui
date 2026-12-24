import { AlertTriangle, CheckCircle2, Info, WifiOff } from 'lucide-react'
import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/cn'

const tones = {
  danger: { box: 'bg-danger-bg text-danger-strong', Icon: AlertTriangle },
  warn: { box: 'bg-warn-bg text-warn', Icon: AlertTriangle },
  success: { box: 'bg-success-bg text-success', Icon: CheckCircle2 },
  info: { box: 'bg-info-bg text-info', Icon: Info },
  offline: { box: 'bg-neutral-bg text-neutral', Icon: WifiOff },
} as const

export type NoticeTone = keyof typeof tones

/** Notice bar: a soft tone, no line, 8px corners. Errors use role="alert" so a screen reader announces them. */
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
  const { box, Icon } = tones[tone]
  return (
    <div
      role={tone === 'danger' || tone === 'warn' ? 'alert' : 'status'}
      className={cn('flex flex-wrap items-start gap-x-3 gap-y-2 rounded-control px-3.5 py-2.5 text-sm', box, className)}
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

const boxTones = {
  ok: 'bg-success-bg text-success',
  warn: 'bg-warn-bg text-warn',
  err: 'bg-danger-bg text-danger-strong',
  info: 'bg-info-bg text-info',
  mute: 'bg-selected text-heading',
} as const

export type BoxTone = keyof typeof boxTones

/**
 * A short block of text in a tone, inside a card or a dialog: what a choice will do, why something cannot be done.
 * It announces nothing; a message a person must hear is a `Notice`.
 */
export function Box({ tone = 'mute', className, ...props }: HTMLAttributes<HTMLDivElement> & { tone?: BoxTone }) {
  return <div className={cn('rounded-control px-3 py-2.5 text-sm [overflow-wrap:anywhere]', boxTones[tone], className)} {...props} />
}
