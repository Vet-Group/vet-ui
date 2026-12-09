import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQuery } from '../lib/frappe-core'
import {
  isPreview,
  PREVIEW_AS_METHOD,
  PREVIEW_ROLE,
  PreviewContext,
  previewSession,
  readStoredPreview,
  storePreview,
  useRolePreview,
  type RolePreview,
  type StoredPreview,
} from '../lib/role-preview'
import type { Session } from '../lib/session'

const SessionContext = createContext<Session | null>(null)

/**
 * The signed-in session, and "view as role" for it. Only the chosen group is kept (`sessionStorage`, this tab, this
 * user); the menu it shows is asked from the server on every load, so a change of the matrix shows after a reload. The
 * real roles decide whether a preview may apply.
 */
export function SessionProvider({ value, children }: { value: Session; children: ReactNode }) {
  const allowed = value.roles.includes(PREVIEW_ROLE)
  const [stored, setStored] = useState(() => ownChoice(value.user))
  const [answer, setAnswer] = useState<RolePreview | null>(null)
  const group = allowed && stored !== null && stored.user === value.user ? stored.group : null
  const start = useCallback(
    (next: RolePreview) => {
      if (!next.group) return
      const choice = { user: value.user, group: next.group }
      storePreview(choice)
      setStored(choice)
      setAnswer(next)
    },
    [value.user],
  )
  const stop = useCallback(() => {
    storePreview(null)
    setStored(null)
    setAnswer(null)
  }, [])
  const preview = group !== null && answer?.group === group ? answer : null
  const state = useMemo(() => ({ allowed, preview, start, stop }), [allowed, preview, start, stop])
  return (
    <SessionContext.Provider value={value}>
      <PreviewContext.Provider value={state}>
        {group ? <PreviewLoader group={group} onAnswer={setAnswer} onFail={stop} /> : null}
        {children}
      </PreviewContext.Provider>
    </SessionContext.Provider>
  )
}

/** The choice stored in this tab when it is USER's; another person's choice, left in the tab, is dropped. */
function ownChoice(user: string): StoredPreview | null {
  const stored = readStoredPreview()
  if (stored === null || stored.user === user) return stored
  storePreview(null)
  return null
}

/** Asks the server for the menu of the stored group; an error or an answer that is not one ends the preview. */
function PreviewLoader({ group, onAnswer, onFail }: { group: string; onAnswer: (preview: RolePreview) => void; onFail: () => void }) {
  const query = useQuery<unknown>(PREVIEW_AS_METHOD, { group })
  const failed = query.error !== null
  useEffect(() => {
    if (failed) onFail()
    else if (query.data !== null) {
      if (isPreview(query.data) && query.data.group === group) onAnswer(query.data)
      else onFail()
    }
  }, [failed, query.data, group, onAnswer, onFail])
  return null
}

/** The logged-in user, with the previewed roles while a System Manager views the Workspace as a group. Only rendered below the shell, which exists only with a session. */
export function useSession(): Session {
  const session = useContext(SessionContext)
  const { preview } = useRolePreview()
  const shown = useMemo(() => (session ? previewSession(session, preview) : null), [session, preview])
  if (!shown) throw new Error('useSession outside SessionProvider')
  return shown
}
