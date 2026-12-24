/** Where a person signs in again; it returns to the workspace afterwards. */
export const LOGIN_URL = '/login?redirect-to=/workspace'

/** The form that asks for something (Góp ý), with the page the person is on: "Gửi đề nghị" of a screen they may not see. */
export const requestUrl = (): string =>
  `/workspace/feedback?from=${encodeURIComponent((window.location.pathname + window.location.search).replace(/^\/workspace/, '') || '/')}`

/** Where the realtime server of this site listens. `port` is set only on a developer bench, where it is not the page's port. */
export interface SocketTarget {
  site: string
  port?: string
}

export interface Session {
  user: string
  full_name: string
  roles: string[]
  /** Absent on the dev server and the offline shell: there is no socket to connect to. */
  socket?: SocketTarget
  /** The ERP release (`vet_erp.__version__`) and the first 7 characters of the running commit; absent on the dev server and the offline shell. */
  version?: string
  sha?: string
  /** Path of the profile picture (User.user_image); absent when the person has none. */
  user_image?: string
  /** Keycloak account page of the realm; absent when the person does not sign in through SSO. */
  account_url?: string
  /** The spaces of the apps installed on the site (`vet_workspace/app_spaces.py`); absent on the dev server without them. */
  spaces?: AppSpaceData[]
  /** Staging only (site config `vet_app_spaces_win`): an app's space replaces the shell's own space of the same id. */
  app_spaces_win?: boolean
}

/** A screen of a space: its route, and the features (any of) that open it to a person. */
export interface SpaceScreenData {
  id: string
  label: string
  path: string
  features: string[]
}

/**
 * The data of a space an app ships (`<app>/public/workspace/space.json`, ADR-14): the app, the space id (its screens
 * live under `/<id>`), the label, a lucide icon name, its place among the spaces and, optionally, the read method of
 * its Ctrl+K results.
 */
export interface AppSpaceData {
  app: string
  id: string
  label: string
  icon: string
  order: number
  sub: SpaceScreenData[]
  palette?: { method: string; group: string }
}

const isText = (value: unknown): value is string => typeof value === 'string' && value !== ''

function parseScreen(value: unknown, id: string): SpaceScreenData | null {
  if (typeof value !== 'object' || value === null) return null
  const { id: screen, label, path, features } = value as Record<string, unknown>
  if (!isText(screen) || !isText(label) || !isText(path) || !Array.isArray(features) || !features.every(isText)) return null
  // A space's screens live under its own id, plain segments with no `..`: it cannot lead into another space's routes.
  if (!new RegExp(`^/${id}(/[A-Za-z0-9_-]+)*$`).test(path)) return null
  return { id: screen, label, path, features }
}

/** One space of the server's list, or null when it is not one (it is then left out, never half shown). */
export function parseAppSpace(value: unknown): AppSpaceData | null {
  if (typeof value !== 'object' || value === null) return null
  const { app, id, label, icon, order, sub, palette } = value as Record<string, unknown>
  if (!isText(app) || !isText(id) || !/^[a-z][a-z0-9-]*$/.test(id) || !isText(label) || !isText(icon)) return null
  if (typeof order !== 'number' || !Array.isArray(sub) || !sub.length) return null
  const screens = sub.map((screen) => parseScreen(screen, id))
  if (!screens.every((screen) => screen !== null)) return null
  const space: AppSpaceData = { app, id, label, icon, order, sub: screens }
  if (palette !== undefined) {
    const { method, group } = (palette ?? {}) as Record<string, unknown>
    if (!isText(method) || !isText(group)) return null
    space.palette = { method, group }
  }
  return space
}

function parseSocket(value: unknown): SocketTarget | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const { site, port } = value as Record<string, unknown>
  if (typeof site !== 'string' || site === '') return undefined
  return typeof port === 'string' && /^\d{2,5}$/.test(port) ? { site, port } : { site }
}

/** Narrows untrusted JSON (the page's embedded session, the dev endpoint) to a Session. */
export function parseSession(value: unknown): Session | null {
  if (typeof value !== 'object' || value === null) return null
  const { user, full_name: fullName, roles, socket, version, sha, user_image: image, account_url: account, spaces, app_spaces_win: appSpacesWin } = value as Record<
    string,
    unknown
  >
  if (typeof user !== 'string' || user === '' || user === 'Guest') return null
  if (typeof fullName !== 'string') return null
  if (!Array.isArray(roles) || !roles.every((role) => typeof role === 'string')) return null
  const target = parseSocket(socket)
  const session: Session = { user, full_name: fullName, roles }
  if (target) session.socket = target
  if (typeof version === 'string' && version !== '') session.version = version
  if (typeof sha === 'string' && sha !== '') session.sha = sha
  if (typeof image === 'string' && image !== '') session.user_image = image
  // Only a web address: the value ends up in an href.
  if (typeof account === 'string' && /^https?:\/\//.test(account)) session.account_url = account
  if (Array.isArray(spaces)) session.spaces = spaces.map(parseAppSpace).filter((space) => space !== null)
  if (appSpacesWin === true) session.app_spaces_win = true
  return session
}

/**
 * Session Frappe rendered into the page. Null when the page is the raw template (the offline shell
 * served by the service worker, or the dev server) or the JSON is not a session.
 */
export function readEmbeddedSession(doc: Document): Session | null {
  const text = doc.getElementById('vet-session')?.textContent?.trim()
  if (!text || text.startsWith('{{')) return null
  try {
    return parseSession(JSON.parse(text))
  } catch {
    return null
  }
}

/** True when window.csrf_token holds a real token and not the template placeholder. */
export function hasCsrfToken(token: unknown): boolean {
  return typeof token === 'string' && token !== '' && !token.startsWith('{{')
}

/**
 * Dev server only: vite.config.ts answers /__dev/session with the CSRF token and session of the
 * browser's own backend login, which the page would otherwise have rendered.
 */
export async function loadDevSession(): Promise<Session | null> {
  const response = await fetch('/__dev/session', { credentials: 'same-origin' })
  if (!response.ok) return null
  const body = (await response.json()) as { csrf_token?: string; session?: unknown }
  if (typeof body.csrf_token === 'string') window.csrf_token = body.csrf_token
  return parseSession(body.session)
}
