import { fnv1a } from './store-color'

/** Tones a person's avatar may get: `--vet-person-1` to `--vet-person-36` in tokens.css, hues ten degrees apart. */
export const PERSON_TONE_COUNT = 36

/** Tone number (1 to 36) of a person: it follows the account's e-mail, so a renamed person keeps their colour. */
export function personTone(email: string): number {
  return (fnv1a(email.trim().toLowerCase()) % PERSON_TONE_COUNT) + 1
}

/** The CSS of a person's avatar: the letters and the soft disc behind them. */
export function personColours(email: string): { tone: number; color: string; background: string } {
  const tone = personTone(email)
  return { tone, color: `var(--vet-person-${tone})`, background: `var(--vet-person-${tone}-bg)` }
}

/** The first letter of the first and of the last word of a full name, upper case; one letter for a single word. */
export function initials(fullName: string): string {
  const words = fullName.trim().split(/\s+/u).filter(Boolean)
  const first = words[0]
  const last = words[words.length - 1]
  if (!first || !last) return '?'
  const letter = (word: string) => Array.from(word)[0] ?? ''
  return (words.length === 1 ? letter(first) : letter(first) + letter(last)).toLocaleUpperCase('vi')
}
