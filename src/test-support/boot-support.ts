import type { Query } from '../lib/frappe-core'
import type { Boot } from '../types/boot'

/**
 * The warehouse keys of the role x feature matrix and the outbound flag a person of each role gets by default, as the
 * server's registry (`vet_erp/core/feature_access.py`) and `stock_outbound.may_open_queue` give them;
 * `vet_erp/core/tests/test_stock_features.py` checks this table against the registry. Fixtures build the boot of a
 * person from it, so a test reads `features` and `flags`, never a list of roles.
 */
export const WAREHOUSE_DEFAULTS: Record<string, { features: readonly string[]; outbound?: true }> = {
  'VET Warehouse': {
    features: [
      'stock.item_marks',
      'stock.make_request.ask',
      'stock.make_request.read',
      'stock.packing',
      'stock.page',
      'stock.to_make',
      'stock.work_order.read',
    ],
    outbound: true,
  },
  'VET Operations Lead': {
    features: [
      'stock.counts.read',
      'stock.item_marks',
      'stock.make_request.ask',
      'stock.make_request.read',
      'stock.operations',
      'stock.packing',
      'stock.packing.rules.edit',
      'stock.packing.rules.review',
      'stock.page',
      'stock.to_make',
      'stock.work_order.read',
    ],
    outbound: true,
  },
  'Stock Manager': {
    features: [
      'stock.counts.read',
      'stock.item_marks',
      'stock.make_request.read',
      'stock.material_issue',
      'stock.operations',
      'stock.page',
      'stock.to_make',
      'stock.work_order.read',
    ],
  },
  'Stock User': { features: ['stock.counts.read', 'stock.material_issue', 'stock.page', 'stock.work_order.read'] },
  'VET Operations': { features: ['stock.page'] },
  'VET Coordinator': {
    features: ['stock.make_request.ask', 'stock.make_request.read', 'stock.packing', 'stock.packing.rules.edit', 'stock.page'],
  },
  'VET Catalog': { features: ['stock.packing', 'stock.page'] },
  'VET Finance': {
    features: ['stock.counts.read', 'stock.operations', 'stock.page', 'stock.work_order.read'],
  },
  'VET Labour Pay': { features: ['stock.labour.money'] },
  'VET Labour Viewer': { features: ['stock.labour.read'] },
  'System Manager': {
    features: [
      'stock.counts.read',
      'stock.make_request.read',
      'stock.operations',
      'stock.packing',
      'stock.packing.rules.edit',
      'stock.packing.rules.review',
      'stock.page',
      'stock.work_order.read',
    ],
  },
  'Manufacturing User': { features: ['stock.material_issue', 'stock.to_make', 'stock.work_order.make', 'stock.work_order.read'] },
  // The design board's roles hold no stock key.
  'VET Seller': { features: [] },
  'VET CS': { features: [] },
  'VET Designer': { features: [] },
  'VET Creative Lead': { features: [] },
  'VET HR': { features: [] },
  'VET Design Partner': { features: [] },
  'VET Staff': { features: [] },
}

/** The features and flags a person with `roles` has when the PO changed nothing. */
export function defaultsOf(roles: readonly string[]): Pick<Boot['user'], 'features' | 'flags'> {
  const found = roles.map((role) => WAREHOUSE_DEFAULTS[role]).filter((entry) => entry !== undefined)
  return {
    features: [...new Set(found.flatMap((entry) => entry.features))].sort(),
    flags: { may_open_outbound: found.some((entry) => entry.outbound === true), edits_feature_matrix: roles.includes('System Manager') },
  }
}

/** A boot as the server sends it, for a person with `roles` (by default their features and flags). */
export function bootOf(roles: readonly string[] = [], access: Partial<Pick<Boot['user'], 'features' | 'flags'>> = {}): Boot {
  return {
    user: {
      name: 'a@example.test',
      full_name: 'A',
      roles: [...roles],
      is_system_user: true,
      may_open_desk: false,
      stores: [],
      all_stores: true,
      ...defaultsOf(roles),
      ...access,
    },
    kpis: { overdue: 0, open_tasks: 0 },
    badges: { work: 0, fulfillment: null, notifications: 0, fulfillment_nav: null },
    timezone: 'Asia/Ho_Chi_Minh',
    capped: false,
    upcoming: { tasks: [] },
  } as Boot
}

/** The boot the mocked `useBoot` answers in a test file that mocks `@/lib/frappe` with `withBoot`; `pending` keeps it loading. */
export const bootState: { boot: Boot | null; pending: boolean; offline: boolean } = { boot: null, pending: false, offline: false }

/**
 * The shell's `@/lib/frappe` (or this package's `lib/frappe-core`, which the board's screens read) with `useBoot` answering `bootState`, for
 * `vi.mock('@/lib/frappe', async (original) => withBoot(await original()))`. `renderAt` sets `bootState.boot` to the
 * boot of the roles it signs in with.
 */
export function withBoot<T extends object>(module: T): T {
  const useBoot = (): Query<Boot> => ({
    data: bootState.pending || bootState.offline ? null : bootState.boot,
    loading: bootState.pending,
    error: null,
    offline: bootState.offline,
    reload: () => undefined,
  })
  return { ...module, useBoot }
}
