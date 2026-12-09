import type { Boot } from '../types/boot'

/**
 * Whether the person has a feature of the role x feature matrix (`boot().user.features`, the keys of
 * `vet_erp/core/feature_access.py`). The menu and buttons read this instead of lists of roles; the server checks the
 * same key on every request, so a boot loaded before a change only shows a stale menu until the next reload.
 */
export function hasFeature(boot: Pick<Boot, 'user'> | null | undefined, key: string): boolean {
  return boot?.user.features.includes(key) ?? false
}
