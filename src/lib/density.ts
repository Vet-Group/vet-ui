import { useCallback, useSyncExternalStore } from 'react'

/** Row density of tables (V5.1 GD-03.5): roomy 56px, comfortable 48px (the default for everyone), compact 40px. Only this choice is stored in the browser, never anything about orders. */
export type Density = 'roomy' | 'comfortable' | 'compact'

const KEY_PREFIX = 'vet.density:'
const listeners = new Set<() => void>()

const isDensity = (value: unknown): value is Density => value === 'roomy' || value === 'comfortable' || value === 'compact'

export const defaultDensity = (): Density => 'comfortable'

export function readDensity(user: string): Density {
  try {
    const stored = window.localStorage.getItem(KEY_PREFIX + user)
    if (isDensity(stored)) return stored
  } catch {
    // Storage blocked: the default is used and the choice lasts until the page closes.
  }
  return defaultDensity()
}

export function writeDensity(user: string, density: Density): void {
  try {
    window.localStorage.setItem(KEY_PREFIX + user, density)
  } catch {
    // A preference that cannot be saved is not worth an error message.
  }
  listeners.forEach((listener) => listener())
}

/** Density of `user`, remembered per person on this browser; changing it updates every table at once. */
export function useDensity(user: string, roles?: readonly string[]): [Density, (next: Density) => void]
export function useDensity(user: string): [Density, (next: Density) => void] {
  const density = useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange)
      window.addEventListener('storage', onChange)
      return () => {
        listeners.delete(onChange)
        window.removeEventListener('storage', onChange)
      }
    },
    // A string, so the snapshot is stable between reads.
    () => readDensity(user),
    () => 'comfortable' as Density,
  )
  const set = useCallback((next: Density) => writeDensity(user, next), [user])
  return [density, set]
}
