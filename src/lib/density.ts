import { useCallback, useSyncExternalStore } from 'react'

/** Row density of tables (UX-12). Only this choice is stored in the browser, never anything about orders. */
export type Density = 'comfortable' | 'compact'

const KEY_PREFIX = 'vet.density:'
/** Roles that work through long lists all day start compact; everyone else comfortable. */
const COMPACT_ROLES = ['VET CS', 'VET Operations']
const listeners = new Set<() => void>()

const isDensity = (value: unknown): value is Density => value === 'comfortable' || value === 'compact'

export function defaultDensity(roles: readonly string[]): Density {
  return COMPACT_ROLES.some((role) => roles.includes(role)) ? 'compact' : 'comfortable'
}

export function readDensity(user: string, roles: readonly string[]): Density {
  try {
    const stored = window.localStorage.getItem(KEY_PREFIX + user)
    if (isDensity(stored)) return stored
  } catch {
    // Storage blocked: the default is used and the choice lasts until the page closes.
  }
  return defaultDensity(roles)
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
export function useDensity(user: string, roles: readonly string[]): [Density, (next: Density) => void] {
  const rolesKey = roles.join('|')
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
    () => readDensity(user, rolesKey ? rolesKey.split('|') : []),
    () => 'comfortable' as Density,
  )
  const set = useCallback((next: Density) => writeDensity(user, next), [user])
  return [density, set]
}
