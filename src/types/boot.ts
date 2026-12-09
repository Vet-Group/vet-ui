/** What `boot` answers (vet_workspace/api.py): the person, their menu and their numbers, read by every space. */

/** What sort of work a ToDo is, by the record it names; the list groups by it. */
/**
 * What sort of work a ToDo is. `dropship`: approving, checking or placing at a dropship source (its outbox row);
 * `pay_at_source`: paying a dropship source for an order it took (its supplier order). Both keep the server's words.
 * `hold`: a hold past its time, which names its order. `ticket`: a ticket on an order given to the person, sent only
 * while they may read it; its title is the server's words ("Ticket {code} · {what to do}").
 */
export type WorkKind =
  | 'tracking'
  | 'notice'
  | 'manual'
  | 'cancel'
  | 'dropship'
  | 'pay_at_source'
  | 'hold'
  | 'design'
  | 'swap'
  | 'order_task'
  | 'make_request'
  | 'work_order'
  | 'ticket'
  | 'design_task'
  | 'other'

/** What the row of a late tracking number says of it, for an order the person may read. */
export interface WorkTracking {
  /** The supplier codes the order waits for. */
  suppliers: string[]
  supplier_orders: string[]
  order_name: string | null
  store: string | null
  /** The oldest open blocker, the one "Đóng việc" closes when it is the only one. */
  blocker: string
  /** The oldest one about an item: only those open the dialog to enter a number. */
  line_blocker: string | null
  open_count: number
  item_count: number
  /** Server datetime the first blocker opened. */
  late_since: string
  /** Server datetime the first supplier order was made. */
  sent_at: string | null
}

export interface WorkTask {
  todo: string
  kind: WorkKind
  /** Only for a late tracking number on an order the person may read. */
  tracking: WorkTracking | null
  title: string | null
  /** YYYY-MM-DD, or null when neither the Task nor the ToDo has a date. */
  due: string | null
  /** The due date has passed; the server sorts these first. */
  overdue: boolean
  priority: 'Low' | 'Medium' | 'High' | null
  project: string | null
  reference_type: string | null
  reference_name: string | null
  /**
   * The order a task on an order, a manual supplier's task, a cancel at a supplier, a design request or a ticket is about, when
   * the person may read it: the work opens on the page of that order. Null for any other ToDo.
   */
  order: string | null
  /** The task to tell a customer the tracking number of a line (a store that has no push); its line is `reference_name`. */
  customer_notice?: boolean
  /** State of the line a `customer_notice` task is about. */
  line_state?: string | null
  /**
   * Server datetime the work opened: a supplier's task since its outbox row (kept when the task is given back), anything
   * else since its ToDo. Absent on an older server.
   */
  opened_at?: string
  /**
   * What a ToDo about a supplier's task or its cancel says of it; absent for any other ToDo and on an older server. Never
   * the order, its store or its customer: `order` alone names the order, for a person who may read it.
   */
  supplier_order?: string | null
  supplier?: string | null
  /** How many items the supplier order has. */
  line_count?: number
  /** The task is the warehouse's (a supplier with a warehouse of ours): it opens on Kho › Xuất đơn. */
  warehouse?: boolean
  /** A test task (an outbox row of a test, or a ToDo marked `[TEST] `). */
  test?: boolean
  /**
   * A warehouse's work or a manual supplier's task open for more than a day since `opened_at`, as Xuất đơn and the
   * cards of a wave count it.
   */
  late?: boolean
  /** The order's number on the channel; sent only with `order`, so a row without `order` has none. */
  order_name?: string | null
}

/** A number per Fulfillment screen; null for a screen the user may not open. */
export interface FulfillmentNav {
  /** Orders with a line still alive. */
  orders: number | null
  /** Blockers of the user's own team that stop an order. */
  check: number | null
  /** Supplier orders at a supplier plus lines a dispatch refused. */
  production: number | null
  /** Dispatch Waves an older cut-off left with proposals. */
  waves: number | null
  /** Tracking pushes that failed plus tracking numbers not yet attached to a line. */
  shipping: number | null
  /** Places (templates, offerings, variants) holding orders. */
  catalog: number | null
  /** Print files waiting for approval. */
  artwork: number | null
  /** Routing policies in Draft. */
  allocation: number | null
}

export interface Boot {
  user: {
    name: string
    full_name: string
    roles: string[]
    is_system_user: boolean
    /** Administrator, break-glass, System Manager or Operations Lead: the server sends anyone else from Desk to the Workspace. */
    may_open_desk: boolean
    /** Codes of the stores the user may see, sorted; shown upper-case by the screens. */
    stores: string[]
    /** True when no store limits the user. `stores` empty with this false: a store-scoped person with no store yet. */
    all_stores: boolean
    /** Keys of the role x feature matrix the user has (`vet_erp/core/feature_access.py`); read with `hasFeature`. */
    features: string[]
    /** Results of gates locked in code that the SPA needs to know, computed by the server's own predicate. */
    flags: Record<string, boolean>
  }
  kpis: {
    overdue: number
    working: number
    open_tasks: number
    /** Null when the user may not read Timesheet. */
    hours_this_week: number | null
  }
  /** `fulfillment` is the orders a blocker stops in the user's stores; null for people outside fulfillment. */
  badges: {
    work: number
    fulfillment: number | null
    notifications: number
    /** What each Fulfillment screen has waiting, by the user's rights and stores; null for people outside fulfillment. */
    fulfillment_nav: FulfillmentNav | null
  }
  /** Site time zone; the screens assume Asia/Ho_Chi_Minh and warn when it differs. */
  timezone: string
  /** True when a count stopped at the server's limit, so it is shown as "500+". */
  capped: boolean
  /** Native Desk lists the user may open (WORK-02). */
  desk: { task: boolean; project: boolean; timesheet: boolean }
  upcoming: { tasks: WorkTask[] }
  /** Code → the name people know a supplier by (ANTPRINT → AnPrints), only for a supplier whose name is not its code. */
  supplier_labels?: Record<string, string>
  /** Store code → the name people read the store by (bv → EBV), only for a store that has a display name. */
  store_labels?: Record<string, string>
  /**
   * Preparing SKUs, for people of fulfillment: SKUs a listing brought in the last 30 days without their print file, and
   * (the Operations Lead only) the places holding Catalog. Absent for anyone else.
   */
  intake?: { new_without_file: number; new_without_file_capped: boolean; catalog_holding?: number }
}
