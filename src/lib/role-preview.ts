import { createContext, useContext } from 'react'
import type { Session } from './session'
import type { Boot } from '../types/boot'

/** Only a System Manager may look at the Workspace as another group sees it (`vet_workspace/role_preview.py`). */
export const PREVIEW_ROLE = 'System Manager'
/** The server method that lists the groups and answers the preview of one. */
export const PREVIEW_AS_METHOD = 'vet_erp.vet_workspace.role_preview.preview_as'
const KEY = 'vet.rolePreview'
/** Roles Frappe gives every signed-in System User; the banner leaves them out. */
export const AUTOMATIC_ROLES: readonly string[] = ['All', 'Guest', 'Desk User']

/** A Keycloak group of the role mapping and the roles SSO gives it. */
export interface PreviewGroup {
  group: string
  description: string
  roles: string[]
}

/** What `preview_as(group)` answers: the part of boot the menu reads, computed for the group's roles. */
export interface RolePreview {
  group: string | null
  user: Pick<Boot['user'], 'roles' | 'features' | 'may_open_desk' | 'flags'>
  desk: Boot['desk']
}

/** The group a person chose to preview in this tab; the menu is asked again from the server on every load. */
export interface StoredPreview {
  user: string
  group: string
}

export interface PreviewState {
  /** The real session holds `PREVIEW_ROLE`; a preview applies only then. */
  allowed: boolean
  preview: RolePreview | null
  start: (preview: RolePreview) => void
  stop: () => void
}

export const PreviewContext = createContext<PreviewState>({ allowed: false, preview: null, start: () => undefined, stop: () => undefined })

export const useRolePreview = (): PreviewState => useContext(PreviewContext)

const isStrings = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === 'string')
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const isFlags = (value: unknown): value is Record<string, boolean> => isRecord(value) && Object.values(value).every((flag) => typeof flag === 'boolean')

/** Narrows the server's answer; anything else leaves the Workspace as it is. */
export function isPreview(value: unknown): value is RolePreview {
  if (!isRecord(value) || !isRecord(value.user) || !isRecord(value.desk)) return false
  const { group, user, desk } = value
  return (
    (group === null || typeof group === 'string') &&
    isStrings(user.roles) &&
    isStrings(user.features) &&
    typeof user.may_open_desk === 'boolean' &&
    isFlags(user.flags) &&
    [desk.task, desk.project, desk.timesheet].every((open) => typeof open === 'boolean')
  )
}

/** The stored choice, or null; a value that is not one is removed. */
export function readStoredPreview(): StoredPreview | null {
  try {
    const raw = window.sessionStorage.getItem(KEY)
    if (raw === null) return null
    let value: unknown = null
    try {
      value = JSON.parse(raw)
    } catch {
      // Removed below like any other value that is not a choice.
    }
    if (isRecord(value) && typeof value.user === 'string' && typeof value.group === 'string' && value.group !== '') {
      return { user: value.user, group: value.group }
    }
    window.sessionStorage.removeItem(KEY)
    return null
  } catch {
    return null
  }
}

export function storePreview(choice: StoredPreview | null): void {
  try {
    if (choice) window.sessionStorage.setItem(KEY, JSON.stringify(choice))
    else window.sessionStorage.removeItem(KEY)
  } catch {
    // Storage refused: the preview still holds until the page reloads.
  }
}

/** Signing out ends the preview: the next person in this tab starts from their own menu. */
export const forgetRolePreview = (): void => storePreview(null)

/**
 * The one place the preview reaches the shell: `useSession` and `useBoot` pass their answer through these, so the menu,
 * tabs and role-gated buttons see the previewed roles, features and flags. Data and counts stay the real session's.
 */
export function previewSession(session: Session, preview: RolePreview | null): Session {
  return preview ? { ...session, roles: preview.user.roles } : session
}

export function previewBoot(boot: Boot | null, preview: RolePreview | null): Boot | null {
  if (!boot || !preview) return boot
  const { roles, features, may_open_desk: mayOpenDesk, flags } = preview.user
  const { task, project, timesheet } = preview.desk
  return { ...boot, user: { ...boot.user, roles, features, may_open_desk: mayOpenDesk, flags }, desk: { task, project, timesheet } }
}
