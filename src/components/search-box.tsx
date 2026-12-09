import { useRef, useState } from 'react'
import { Input } from './ui/field'

/** Search box with its own text and a short delay before it reaches the URL, so each keystroke is not a request. */
export function SearchBox({
  value,
  onSearch,
  label,
  placeholder,
}: {
  value: string
  onSearch: (text: string) => void
  /** Accessible name, e.g. "Tìm đơn". */
  label: string
  placeholder: string
}) {
  const [text, setText] = useState(value)
  const [seen, setSeen] = useState(value)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // The address changed from outside (back button, a shared link): follow it. Typing does not trigger this.
  if (value !== seen) {
    setSeen(value)
    setText(value)
  }
  const change = (next: string) => {
    setText(next)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => onSearch(next), 350)
  }
  return (
    <Input
      type="search"
      value={text}
      onChange={(event) => change(event.target.value)}
      aria-label={label}
      maxLength={80}
      placeholder={placeholder}
      className="w-auto min-w-[260px] flex-1 px-3 mobile:min-w-0"
    />
  )
}
