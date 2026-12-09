import { useSyncExternalStore } from 'react'

/** Number of store tones in tokens.css (`--vet-store-1` ... `--vet-store-12`). */
export const STORE_TONE_COUNT = 12

/**
 * Stores that are live today, pinned to the tone of the approved design. Their FNV-1a hashes collide (ENV, NHS and
 * UL share one tone), so each keeps its own colour here, and a store added later keeps its hash tone unless it
 * is pinned too. Add a line when a new store lands on a tone a neighbour already uses.
 */
const OVERRIDES: Record<string, number> = {
  BRAVERICA: 1,
  BV: 2,
  ENV: 3,
  FGL: 4,
  FS365: 5,
  NHS: 6,
  NP: 7,
  UL: 8,
  ULS: 9,
  WNS: 10,
  YALLMARK: 11,
}

/** The code as a key: upper case, no spaces around it. Tones and display names are looked up by it, whatever the case. */
export const storeKey = (code: string): string => code.trim().toUpperCase()

/**
 * The names people read the stores by (`boot().store_labels`, e.g. bv → EBV), keyed by `storeKey`. The shell sets
 * them once boot answers; until then, and for a store without a name, the code is shown in capitals.
 */
let names: Record<string, string> = {}
const listeners = new Set<() => void>()

/** Takes the code → name table of boot and redraws every screen that shows a store, when the table changed. */
export function setStoreNames(labels: Record<string, string>): void {
  const next = Object.fromEntries(Object.entries(labels).map(([code, name]) => [storeKey(code), name]))
  if (JSON.stringify(next) === JSON.stringify(names)) return
  names = next
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/**
 * A store as people read it: its display name when it has one, else its code in capitals. Only the display changes;
 * every value sent, filtered on or put in a link stays the stored code.
 */
export const displayStore = (code: string): string => names[storeKey(code)] ?? storeKey(code)

/** `displayStore` for a component: it draws again when the names of boot arrive. */
export function useDisplayStore(): (code: string) => string {
  useSyncExternalStore(subscribe, () => names)
  return displayStore
}

/** 32-bit FNV-1a of a string, as an unsigned integer. */
export function fnv1a(text: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash >>> 0
}

/** Tone number (1 to 12) of a store code; the same code always gets the same tone, whatever its case or name. */
export function storeTone(code: string): number {
  const key = storeKey(code)
  return OVERRIDES[key] ?? (fnv1a(key) % STORE_TONE_COUNT) + 1
}
