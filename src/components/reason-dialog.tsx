import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { ErrorNotice } from './error-notice'
import { Button } from './ui/button'
import { Dialog, DialogBody, DialogContent, DialogFooter } from './ui/dialog'
import type { UiError } from '../lib/errors'

export function ReasonField({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        maxLength={500}
        className="w-full resize-y rounded-control border border-line bg-surface px-2.5 py-2 text-[13.5px]"
      />
    </div>
  )
}

/** A text input with its label, the shape every field of the tracking and manual order dialogs has. */
export function TextField({
  label,
  value,
  onChange,
  hint,
  ...rest
}: {
  label: string
  value: string
  onChange: (value: string) => void
  hint?: ReactNode
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 rounded-control border border-line bg-surface px-2.5 text-[13.5px] mobile:h-11"
        {...rest}
      />
      {hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </div>
  )
}

/**
 * A confirmation that needs a reason and nothing else ("Thử báo lại", closing an overdue). `run` does the call and
 * answers the sentence to show; a failure stays in this window in the server's words and nothing is closed.
 */
export function ReasonDialog({
  open,
  title,
  description,
  reasonLabel,
  confirmLabel,
  run,
  onClose,
  onDone,
}: {
  open: boolean
  title: string
  description: string
  reasonLabel: string
  confirmLabel: string
  run: (reason: string) => Promise<string>
  onClose: () => void
  onDone: (message: string) => void
}) {
  return open ? (
    <ReasonBody
      title={title}
      description={description}
      reasonLabel={reasonLabel}
      confirmLabel={confirmLabel}
      run={run}
      onClose={onClose}
      onDone={onDone}
    />
  ) : null
}

function ReasonBody({
  title,
  description,
  reasonLabel,
  confirmLabel,
  run,
  onClose,
  onDone,
}: Omit<Parameters<typeof ReasonDialog>[0], 'open'>) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<UiError | null>(null)

  const submit = async () => {
    setError(null)
    setBusy(true)
    try {
      onDone(await run(reason.trim()))
    } catch (failure) {
      setError(failure as UiError)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(next) => (!next && !busy ? onClose() : undefined)}>
      <DialogContent title={title} description={description}>
        <DialogBody>
          {error ? <ErrorNotice error={error} /> : null}
          <ReasonField value={reason} onChange={setReason} label={reasonLabel} />
        </DialogBody>
        <DialogFooter>
          <Button onClick={onClose} disabled={busy}>
            Đóng
          </Button>
          <Button variant="primary" disabled={reason.trim() === '' || busy} onClick={() => void submit()}>
            {busy ? 'Đang ghi…' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
