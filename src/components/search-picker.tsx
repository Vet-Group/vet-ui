import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { useListKeys, type ListKeys } from '../lib/list-keys'
import { useDebounced } from '../lib/use-debounced'
import { Button } from './ui/button'
import { Input } from './ui/field'

/** What a search on the server answers with: the shape of every read of the Workspace. */
export interface Found<T> {
  data: T[] | null
  loading: boolean
}

/** The letters of a search on the server: `text` as typed, and `q`, trimmed, once the typing stops. */
export function useSearchText(delay = 250) {
  const [text, setText] = useState('')
  return { text, setText, q: useDebounced(text.trim(), delay) }
}

/**
 * The options under a search box, for `useListKeys`: a framed list that scrolls, one button to an option, the marked one on
 * the tone of a hovered row. `children` follow the options, e.g. a line that says nothing was found.
 */
export function SearchOptions<T>({
  keys,
  label,
  items,
  idOf,
  onPick,
  render,
  busy = false,
  divided = false,
  className,
  optionClassName,
  children,
}: {
  keys: ListKeys
  /** Name of the list for a screen reader, e.g. "Đơn tìm thấy". */
  label: string
  items: readonly T[]
  idOf: (item: T) => string
  onPick: (item: T) => void
  render: (item: T) => ReactNode
  busy?: boolean
  /** A thin line between two options. */
  divided?: boolean
  className?: string
  optionClassName?: string
  children?: ReactNode
}) {
  return (
    <ul id={keys.listId} role="listbox" aria-label={label} aria-busy={busy || undefined} className={cn('m-0 max-h-48 list-none overflow-y-auto rounded-card border border-line p-0', className)}>
      {items.map((item, index) => (
        <li key={idOf(item)} id={keys.optionId(index)} role="option" aria-selected={index === keys.current} className={divided ? 'border-b border-divider last:border-b-0' : undefined}>
          <button
            type="button"
            tabIndex={-1}
            onClick={() => onPick(item)}
            className={cn('flex min-h-11 w-full min-w-0 flex-col items-start justify-center px-3 py-1.5 text-left text-label hover:bg-divider', index === keys.current && 'bg-divider', optionClassName)}
          >
            {render(item)}
          </button>
        </li>
      ))}
      {children}
    </ul>
  )
}

/** A line of `SearchOptions` that is no option: still searching, or nothing found. */
export function SearchNote({ children }: { children: ReactNode }) {
  return <li className="px-3 py-2 text-label text-secondary">{children}</li>
}

type DataProps = Record<`data-${string}`, string>

export interface SearchPickerProps<T> {
  label: string
  /** Name of the list for a screen reader. */
  listLabel: string
  placeholder: string
  maxLength?: number
  hint?: string
  /** The id chosen; null or empty for none. */
  value: string | null
  /** An id when one is chosen, null when "Đổi" clears the choice. */
  onChange: (id: string | null) => void
  /** From `useSearchText`: the screen reads the records of `search.q`, and only while nothing is chosen. */
  search: ReturnType<typeof useSearchText>
  /** What that read answered. */
  found: Found<T>
  idOf: (item: T) => string
  /** The two lines of a record in the list. */
  linesOf: (item: T) => { title: string; detail?: string }
  /** The two lines of the choice; `item` is null for one made before the picker opened. `linesOf` when not given. */
  chosenLines?: (id: string, item: T | null) => { title: string; detail?: string }
  /** Before the lines of the choice, e.g. an avatar. */
  leading?: (id: string, title: string) => ReactNode
  /** What the list says when nothing matches the letters. */
  empty: (q: string) => string
  /** Escape empties a search that holds letters first; with `keepOpenWhileSearching` the dialog around it stays. */
  escapeClears?: boolean
  divided?: boolean
  inputClassName?: string
  listClassName?: string
  inputProps?: DataProps
  chosenProps?: DataProps
}

/**
 * One record out of many, found on the server by a few letters: a search box with its list under it. Once one is chosen both
 * give way to that record and "Đổi", so a choice is never hidden behind letters that match something else. The screen says how
 * to search and what a record shows; the keys, the focus and the words for a screen reader are here.
 */
export function SearchPicker<T>({
  label,
  listLabel,
  placeholder,
  maxLength = 80,
  hint,
  value,
  onChange,
  search: { text, setText, q },
  found: answer,
  idOf,
  linesOf,
  chosenLines = (id, item) => (item ? linesOf(item) : { title: id }),
  leading,
  empty,
  escapeClears = false,
  divided = false,
  inputClassName,
  listClassName,
  inputProps,
  chosenProps,
}: SearchPickerProps<T>) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const [chosen, setChosen] = useState<T | null>(null)
  const found = answer.data ?? []
  // "Đổi" and the search box take each other's place: the focus follows, or it would fall to the page.
  const focusNext = useRef(false)
  const change = useRef<HTMLButtonElement>(null)
  const box = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (focusNext.current) (change.current ?? box.current)?.focus()
    focusNext.current = false
  }, [value])

  const type = (next: string) => {
    setText(next)
    keys.reset()
  }
  const take = (item: T | null) => {
    setChosen(() => item)
    type('')
    focusNext.current = true
    onChange(item === null ? null : idOf(item))
  }
  const keys = useListKeys({
    count: found.length,
    onPick: (index) => take(found[index] as T),
    onEscape: () => {
      if (!escapeClears || !text) return false
      type('')
      return true
    },
  })

  const hintLine = hint ? (
    <span id={hintId} className="text-xs text-secondary">
      {hint}
    </span>
  ) : null
  if (value) {
    const { title, detail } = chosenLines(value, chosen !== null && idOf(chosen) === value ? chosen : null)
    return (
      <div className="flex flex-col gap-1">
        <span id={id} className="text-label font-medium">
          {label}
        </span>
        <div role="group" aria-labelledby={id} aria-describedby={hintId} className="flex min-h-11 items-center gap-3 rounded-card border border-line bg-selected px-3 py-1.5 text-label" {...chosenProps}>
          {leading?.(value, title)}
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium">{title}</span>
            {detail ? <span className="truncate text-xs text-secondary">{detail}</span> : null}
          </span>
          <Button ref={change} onClick={() => take(null)}>
            Đổi
          </Button>
        </div>
        {hintLine}
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-label font-medium">
        {label}
      </label>
      <Input
        ref={box}
        id={id}
        type="search"
        {...keys.inputProps}
        aria-describedby={hintId}
        data-escape-clears={escapeClears ? '' : undefined}
        maxLength={maxLength}
        value={text}
        placeholder={placeholder}
        onChange={(event) => type(event.target.value)}
        className={inputClassName}
        {...inputProps}
      />
      <SearchOptions
        keys={keys}
        label={listLabel}
        items={found}
        idOf={idOf}
        onPick={take}
        busy={answer.loading}
        divided={divided}
        className={cn('mt-1', listClassName)}
        render={(item) => {
          const { title, detail } = linesOf(item)
          return (
            <>
              <span className="font-medium">{title}</span>
              {detail ? <span className="line-clamp-1 text-xs text-secondary">{detail}</span> : null}
            </>
          )
        }}
      >
        {answer.data && found.length === 0 ? <SearchNote>{empty(q)}</SearchNote> : null}
        {!answer.data && answer.loading ? <SearchNote>Đang tìm…</SearchNote> : null}
      </SearchOptions>
      {hintLine}
    </div>
  )
}

/**
 * For `onEscapeKeyDown` of the dialog around a `SearchPicker` with `escapeClears`: Escape in a search that holds letters
 * empties the search and keeps the dialog open; the next Escape closes it.
 */
export function keepOpenWhileSearching(event: KeyboardEvent): void {
  const { target } = event
  if (target instanceof HTMLInputElement && target.dataset.escapeClears !== undefined && target.value !== '') event.preventDefault()
}
