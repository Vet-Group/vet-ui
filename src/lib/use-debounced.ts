import { useEffect, useState } from 'react'

/** `value` after it has stayed the same for `delay` ms, so typing does not make a request for each key. */
export function useDebounced<T>(value: T, delay = 400): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return settled
}

/** A list typed one value to a line or separated by commas: trimmed, without empty entries or repeats, in the order typed. */
export function splitList(text: string): string[] {
  const seen = new Set<string>()
  const values: string[] = []
  for (const part of text.split(/[\n,]/)) {
    const value = part.trim().replace(/\s+/g, ' ')
    const key = value.toLowerCase()
    if (value && !seen.has(key)) {
      seen.add(key)
      values.push(value)
    }
  }
  return values
}
