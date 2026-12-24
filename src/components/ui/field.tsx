import { cloneElement, Fragment, isValidElement, useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

/**
 * The box of every text input, select and text area: 40px (44px to touch on a phone), a line of 3:1, 8px corners. Its focus
 * ring is the blue of the set, not the accent red, so a field being typed in never reads as a field in error.
 */
export const controlClass =
  'w-full min-w-0 rounded-control border border-line-control bg-surface px-2.5 text-sm leading-6 mobile:text-input-touch text-heading placeholder:text-secondary focus-visible:outline-focus disabled:cursor-not-allowed disabled:bg-app disabled:text-secondary'

const lineControl = cn(controlClass, 'h-control mobile:h-control-touch')

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(lineControl, className)} {...props} />
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(lineControl, 'pr-8', className)} {...props} />
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(controlClass, 'min-h-18 resize-y py-1.5', className)} {...props} />
}

// The controls a label names by `for`: only these take the `id` and `aria-describedby` a field gives them.
const LABELLED = new Set<unknown>([Input, Select, Textarea, 'input', 'select', 'textarea'])

/**
 * A labelled field: the label over its control, and a line of help or of error under it. A single input, select or text
 * area is named by the label alone (`for`/`id`) and described by the line under it, so its name is never the label plus
 * its chosen option or its help; any other content stays wrapped in the label, which names it the same way.
 */
export function Field({
  label,
  hint,
  error,
  required = false,
  className,
  children,
}: {
  label: ReactNode
  /** The field must be filled: a "*" after its label (GD-07.8); the form says once what the mark means. */
  required?: boolean
  hint?: ReactNode
  error?: ReactNode
  className?: string
  children: ReactNode
}) {
  const own = useId()
  const star = required ? (
    <span aria-hidden className="ml-0.5 text-danger-strong">
      *
    </span>
  ) : null
  if (isValidElement<{ id?: string; 'aria-required'?: boolean | 'true' | 'false'; 'aria-describedby'?: string; 'aria-invalid'?: boolean | 'true' | 'false' | 'grammar' | 'spelling' }>(children) && LABELLED.has(children.type)) {
    const id = children.props.id ?? own
    const noteId = error || hint ? `${id}-note` : undefined
    const describedBy = [children.props['aria-describedby'], noteId].filter(Boolean).join(' ') || undefined
    return (
      <div className={cn('flex min-w-0 flex-col gap-2 text-sm', className)}>
        <label htmlFor={id} className="text-label leading-5 font-medium">
          {label}
          {star}
        </label>
        {cloneElement(children, { id, 'aria-required': children.props['aria-required'] ?? (required || undefined), 'aria-describedby': describedBy, 'aria-invalid': children.props['aria-invalid'] ?? (error ? true : undefined) })}
        {error ? (
          <span id={noteId} role="alert" className="text-label leading-5 text-danger-strong">
            {error}
          </span>
        ) : null}
        {!error && hint ? (
          <span id={noteId} className="text-xs leading-4.5 text-secondary">
            {hint}
          </span>
        ) : null}
      </div>
    )
  }
  return (
    <label className={cn('flex min-w-0 flex-col gap-2 text-sm', className)}>
      <span className="text-label leading-5 font-medium">
        {label}
        {star}
      </span>
      {required && isValidElement<{ 'aria-required'?: boolean | 'true' | 'false' }>(children) && typeof children.type !== 'string' && children.type !== Fragment
        ? cloneElement(children, { 'aria-required': children.props['aria-required'] ?? true })
        : children}
      {error ? <span role="alert" className="text-label leading-5 text-danger-strong">{error}</span> : null}
      {!error && hint ? <span className="text-xs leading-4.5 text-secondary">{hint}</span> : null}
    </label>
  )
}
