import type { ReactNode } from 'react'

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 mobile:mb-4">
      <div className="min-w-0">
        <h1
          style={{ fontSize: 'var(--vet-text-h1)' }}
          className="m-0 font-semibold leading-tight tracking-tight"
        >
          {title}
        </h1>
        {subtitle ? <p className="m-0 mt-1 text-[13.5px] text-muted [text-wrap:balance]">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}
