import { useEffect, useId, useState, type KeyboardEvent } from 'react'

export interface ListKeysOptions {
  /** How many options the list shows. */
  count: number
  /** Takes the option at `index`: Enter on the marked one. */
  onPick: (index: number) => void
  /** The option marked before a key moves the mark: the first of a list that opens to choose, none (-1) of one that is always there. */
  start?: number
  /** Home and End go to the ends of the list. Without it they stay with the text of the search box. */
  ends?: boolean
  /** Escape; true when the list used the key, so nothing around it closes. */
  onEscape?: () => boolean
}

/**
 * The keys of a search box over a list (`role="combobox"` with a `listbox`): the arrows move a mark over the options and round
 * its ends, Enter takes the marked one, and the focus stays in the box. Spread `inputProps` on the input, give the list
 * `listId` and its options `optionId(index)`. A key that belongs to an input method composing a word (Vietnamese Telex,
 * Chinese, Japanese) is left to it.
 */
export function useListKeys({ count, onPick, start = -1, ends = false, onEscape }: ListKeysOptions) {
  const listId = useId()
  // null: nobody moved the mark yet.
  const [marked, setMarked] = useState<number | null>(null)
  const current = marked !== null && marked < count ? marked : start < count ? start : -1
  const optionId = (index: number) => `${listId}-${index}`
  const markedId = current >= 0 ? `${listId}-${current}` : undefined

  useEffect(() => {
    if (markedId) document.getElementById(markedId)?.scrollIntoView?.({ block: 'nearest' })
  }, [markedId])

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // keyCode 229: Safari ends a composition before the Enter that confirms it.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    const { key } = event
    if ((key === 'ArrowDown' || key === 'ArrowUp') && count) {
      const step = key === 'ArrowDown' ? 1 : -1
      setMarked(current < 0 ? (step > 0 ? 0 : count - 1) : (current + step + count) % count)
    } else if (ends && (key === 'Home' || key === 'End') && count) setMarked(key === 'Home' ? 0 : count - 1)
    // Enter never sends the form around the box, with or without a marked option.
    else if (key === 'Enter') {
      if (current >= 0) onPick(current)
    } else if (!(key === 'Escape' && onEscape?.())) return
    event.preventDefault()
  }

  return {
    current,
    mark: setMarked,
    /** Back to where the mark starts, as when other letters are typed. */
    reset: () => setMarked(null),
    listId,
    optionId,
    inputProps: {
      role: 'combobox',
      'aria-autocomplete': 'list',
      'aria-expanded': true,
      'aria-controls': listId,
      'aria-activedescendant': markedId,
      autoComplete: 'off',
      spellCheck: false,
      onKeyDown,
    } as const,
  }
}

export type ListKeys = ReturnType<typeof useListKeys>
