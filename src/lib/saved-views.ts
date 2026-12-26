import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, type Mutation, type Query } from './frappe-core'

/** Server methods of the saved filter views of a list (vet_workspace/saved_views.py). */
export const SAVED_VIEW_METHOD = {
  views: 'vet_erp.vet_workspace.saved_views.views',
  save: 'vet_erp.vet_workspace.saved_views.save_view',
  setDefault: 'vet_erp.vet_workspace.saved_views.set_default',
  remove: 'vet_erp.vet_workspace.saved_views.delete_view',
} as const

/** The key of a list that keeps views (`orders`, `tickets`, or one an app registers); the server holds its filters. */
export type ViewList = string

export interface SavedView {
  name: string
  title: string
  /** The list's filters as the address carries them, without `?`. */
  query: string
}

export interface SavedViews {
  /** The person's own views of the list. */
  views: SavedView[]
  /** The company's default of the list, shared with everyone who opens it. */
  default: SavedView | null
  /** An Operations Lead: may set or remove the default. */
  can_share: boolean
  /** The parameters of the address that are filters of the list. */
  params: string[]
}

export const useSavedViews = (list: ViewList): Query<SavedViews> => useQuery<SavedViews>(SAVED_VIEW_METHOD.views, { list_key: list })
export const useSaveView = (): Mutation<{ list_key: ViewList; title: string; query: string }, SavedView> => useMutation(SAVED_VIEW_METHOD.save)
export const useSetDefaultView = (): Mutation<{ list_key: ViewList; title: string; query: string }, SavedView> =>
  useMutation(SAVED_VIEW_METHOD.setDefault)
export const useDeleteView = (): Mutation<{ name: string }, { deleted: string }> => useMutation(SAVED_VIEW_METHOD.remove)

/** The filters of the list in an address's search (`?a=1&q=x`): only `params`, without empty values, in their order. */
export function filtersOf(search: string, params: readonly string[]): string {
  const kept = new URLSearchParams()
  for (const [key, value] of new URLSearchParams(search)) if (params.includes(key) && value) kept.append(key, value)
  return kept.toString()
}

/** The address of a view: its query, and the value `search` holds now of each param of `fixed` that the view has none of. */
export function viewSearch(query: string, search: string, fixed: readonly string[]): string {
  const [view, now] = [new URLSearchParams(query), new URLSearchParams(search)]
  const missing = new URLSearchParams(fixed.flatMap((key) => (!view.get(key) && now.get(key) ? [[key, now.get(key) ?? '']] : [])))
  return `?${[query, missing.toString()].filter(Boolean).join('&')}`
}

/** Two queries with the same filters, whatever their order or encoding. */
export function sameFilters(a: string, b: string): boolean {
  const sorted = (query: string) => [...new URLSearchParams(query)].map(([key, value]) => `${key}=${value}`).sort().join('&')
  return sorted(a) === sorted(b)
}

/** Whether the company default of a list was already shown to this person on this browser: it is shown once. */
const SEEN_PREFIX = 'vet.views.default-seen:'

export function defaultSeen(list: ViewList, user: string): boolean {
  try {
    return window.localStorage.getItem(`${SEEN_PREFIX}${list}:${user}`) !== null
  } catch {
    // Storage blocked: treat it as seen, so the default never comes back on every visit.
    return true
  }
}

function markDefaultSeen(list: ViewList, user: string): void {
  try {
    window.localStorage.setItem(`${SEEN_PREFIX}${list}:${user}`, '1')
  } catch {
    // Nothing to keep; the address holds the filters.
  }
}

/** One array for every render: a new one each time would run the effect again. */
export const NO_PARAMS: readonly string[] = []

/**
 * Applies the company default of `list` once, on the first use: when the address had no filter of the list when the
 * screen opened and still has none when the views arrive, nothing on the browser is remembered for the list (`skip`,
 * e.g. the remembered suppliers of Orders) and the default was not shown before. `fixed` names the params the screen
 * always carries (its tab): they are no choice of the person. The address entry is replaced, so Back does not return to
 * the empty list.
 */
export function useSharedDefault(list: ViewList, user: string, data: SavedViews | null, skip: boolean, fixed: readonly string[] = NO_PARAMS): void {
  const location = useLocation()
  const navigate = useNavigate()
  const opened = useRef(location.search)
  const decided = useRef(false)
  useEffect(() => {
    if (decided.current || !data) return
    decided.current = true
    const shared = data.default
    if (!shared || skip || defaultSeen(list, user)) return
    const chosen = data.params.filter((param) => !fixed.includes(param))
    if (filtersOf(opened.current, chosen) || filtersOf(location.search, chosen)) return
    markDefaultSeen(list, user)
    navigate({ pathname: location.pathname, search: viewSearch(shared.query, location.search, fixed) }, { replace: true })
  }, [data, list, user, skip, fixed, location.pathname, location.search, navigate])
}
