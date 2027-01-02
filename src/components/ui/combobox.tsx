import * as PopoverPrimitive from '@radix-ui/react-popover'
import { Check, ChevronDown } from 'lucide-react'
import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { cn } from '../../lib/cn'
import { PopoverContent } from './popover'
import { Input } from './field'

export interface ComboboxOption {
  value: string
  label: string
  detail?: string
  disabled?: boolean
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase()

/**
 * One of a list that is too long for a `Select`: typing narrows it, with or without the marks of Vietnamese. The arrows move,
 * Enter takes, Escape closes; leaving without a choice keeps the one there was. A list that the server searches is a `SearchPicker`.
 */
export function Combobox({
  options,
  value,
  onChange,
  id,
  placeholder,
  empty = 'Không có lựa chọn nào khớp',
  disabled,
  className,
  ...aria
}: {
  options: readonly ComboboxOption[]
  value: string
  onChange: (value: string) => void
  id?: string
  placeholder?: string
  empty?: string
  disabled?: boolean
  className?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
  'aria-required'?: boolean
}) {
  const own = useId()
  const box = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState<string | null>(null)
  const [at, setAt] = useState(0)
  const chosen = options.find((option) => option.value === value)
  const wanted = plain(text ?? '').trim()
  const found = wanted ? options.filter((option) => plain(`${option.label} ${option.detail ?? ''}`).includes(wanted)) : options
  const current = Math.min(at, found.length - 1)

  const show = (next: boolean) => {
    setOpen(next)
    if (next) setAt(Math.max(0, options.findIndex((option) => option.value === value)))
    else setText(null)
  }
  const take = (option: ComboboxOption | undefined) => {
    if (!option || option.disabled) return
    onChange(option.value)
    show(false)
  }
  const press = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    if (step) {
      event.preventDefault()
      if (!open) return show(true)
      const next = Math.max(0, Math.min(found.length - 1, current + step))
      setAt(next)
      document.getElementById(`${own}-${next}`)?.scrollIntoView?.({ block: 'nearest' })
    } else if (event.key === 'Enter' && open) {
      event.preventDefault()
      take(found[current])
    } else if (event.key === 'Escape' && open) {
      // The list closes, not the dialog around it.
      event.stopPropagation()
      show(false)
    } else if (event.key === 'Tab') show(false)
  }

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={show}>
      <PopoverPrimitive.Anchor asChild>
        <span className={cn('relative block min-w-0', className)}>
          <Input
            ref={box}
            id={id}
            role="combobox"
            autoComplete="off"
            aria-expanded={open}
            aria-controls={open ? `${own}-list` : undefined}
            aria-autocomplete="list"
            aria-activedescendant={open && found.length ? `${own}-${current}` : undefined}
            disabled={disabled}
            placeholder={placeholder}
            value={text ?? chosen?.label ?? ''}
            onChange={(event) => {
              if (!open) setOpen(true)
              setText(event.target.value)
              setAt(0)
            }}
            onClick={() => show(true)}
            onKeyDown={press}
            className="pr-9"
            {...aria}
          />
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-icon" aria-hidden />
        </span>
      </PopoverPrimitive.Anchor>
      <PopoverContent
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          if (box.current?.parentElement?.contains(event.target as Node)) event.preventDefault()
        }}
        className="w-(--radix-popover-trigger-width) p-1.5"
      >
        <ul id={`${own}-list`} role="listbox" aria-label={aria['aria-label'] ?? placeholder} className="m-0 flex max-h-72 list-none flex-col overflow-y-auto p-0">
          {found.map((option, index) => (
            <li
              key={option.value}
              id={`${own}-${index}`}
              role="option"
              aria-selected={option.value === value}
              aria-disabled={option.disabled || undefined}
              data-highlighted={index === current ? '' : undefined}
              data-disabled={option.disabled ? '' : undefined}
              // Pressing it keeps the focus in the field.
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => take(option)}
              className="vet-float-row flex min-h-8 cursor-default items-center gap-2 px-3 py-1.5 text-sm mobile:min-h-11"
            >
              <span className="min-w-0 flex-1">
                <span className={cn(option.value === value && 'font-semibold')}>{option.label}</span>
                {option.detail ? <span className="block text-label text-secondary">{option.detail}</span> : null}
              </span>
              {option.value === value ? <Check className="size-4 shrink-0 text-link" aria-hidden /> : null}
            </li>
          ))}
        </ul>
        {found.length ? null : <p className="m-0 px-3 py-2 text-sm text-secondary">{empty}</p>}
      </PopoverContent>
    </PopoverPrimitive.Root>
  )
}
