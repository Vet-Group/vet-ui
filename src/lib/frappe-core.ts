// The reads and writes of the Workspace over frappe-react-sdk, and the boot every space reads: no domain code, so a
// space's own code can use it.
import { useFrappeGetCall, useFrappePostCall } from 'frappe-react-sdk'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import type { SWRConfiguration } from 'swr'
import type { Boot } from '../types/boot'
import { toUiError, type UiError } from './errors'
import { useOnline } from './online'
import { previewBoot, useRolePreview } from './role-preview'

/** The person, their menu and their numbers (vet_workspace/api.py). */
export const BOOT_METHOD = 'vet_erp.vet_workspace.api.boot'

/**
 * Same origin and the session cookie: no URL, no token in storage. The CSRF token that
 * frappe-js-sdk puts on every POST comes from window.csrf_token, which Frappe rendered into the page.
 */
export const swrConfig: SWRConfiguration = {
  revalidateOnFocus: true,
  // Coming back to a window reads every query of its page again: for one person going through their tabs, once a minute is enough.
  focusThrottleInterval: 60_000,
  revalidateOnReconnect: true,
  shouldRetryOnError: false,
  dedupingInterval: 2000,
}

export interface Query<T> {
  /** Null while loading, on error, and while offline: a screen never shows data it could not refresh. */
  data: T | null
  loading: boolean
  error: UiError | null
  offline: boolean
  reload: () => void
  /** The same read, resolved with its answer (null offline or when nothing is asked); for a screen that acts on it. */
  refetch?: () => Promise<T | null>
}

/** The cache key of a read: what `useQuery` asks under, so another screen can have it read again (SWR's `mutate`). */
export const queryKey = (method: string, params?: Record<string, unknown>): string => JSON.stringify([method, params ?? null])

/**
 * `keepPrevious`: while other parameters are asked (the next page, another filter), the answer to the ones before
 * stays as `data` with `loading` true, instead of an empty screen.
 */
export function useQuery<T>(method: string, params: Record<string, unknown> | undefined, enabled = true, { keepPrevious = false } = {}): Query<T> {
  const online = useOnline()
  // A null key makes SWR neither fetch nor serve what it cached: offline shows no old data, and a screen
  // with nothing to ask for yet (no record open) asks nothing.
  const key = online && enabled ? queryKey(method, params) : null
  const { data, error, isLoading, mutate } = useFrappeGetCall<{ message: T }>(method, params, key, keepPrevious ? { keepPreviousData: true } : undefined)
  const uiError = error ? toUiError(error, online) : null
  return {
    data: online && !error ? (data?.message ?? null) : null,
    loading: online && enabled && isLoading,
    error: uiError && uiError.kind !== 'offline' ? uiError : null,
    offline: !online || uiError?.kind === 'offline',
    reload: () => void mutate(),
    refetch: async () => (await mutate())?.message ?? null,
  }
}

/** Boot, with the menu part of "view as role" laid over it while a System Manager previews a group (`lib/role-preview`). */
export function useBoot(): Query<Boot> {
  const query = useQuery<Boot>(BOOT_METHOD, undefined)
  const { preview } = useRolePreview()
  const data = useMemo(() => previewBoot(query.data, preview), [query.data, preview])
  return { ...query, data }
}

export interface Mutation<A, R> {
  /** Resolves with the server's answer; rejects with a UiError. */
  run: (args: A) => Promise<R>
  busy: boolean
}

export function useMutation<A extends Record<string, unknown>, R>(method: string): Mutation<A, R> {
  const { call, loading } = useFrappePostCall<{ message: R }>(method)
  const latest = useRef(call)
  useEffect(() => {
    latest.current = call
  })
  // `run` keeps one identity for the life of the component, so effects can depend on it.
  const run = useCallback(async (args: A): Promise<R> => {
    // Nothing is written without a network: the call is refused up front instead of queued.
    if (!navigator.onLine) throw { ...toUiError({ httpStatus: 0 }, false), sent: false } satisfies UiError
    try {
      return (await latest.current(args)).message
    } catch (failure) {
      throw { ...toUiError(failure, navigator.onLine), sent: true } satisfies UiError
    }
  }, [])
  return { run, busy: loading }
}
