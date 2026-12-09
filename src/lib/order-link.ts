/** The Orders list of Fulfillment; one order is a page under it (`/fulfillment/orders/<order>`). */
export const ORDERS_PATH = '/fulfillment/orders'

/**
 * What a link asks the page of an order to open, each the name of its record: a manual supplier's task (its outbox
 * row), the answer to a cancel at a supplier (the supplier order), a design request, what fixes a blocker, or a request
 * to replace an item.
 */
export const DIALOG_KEYS = ['task', 'cancel', 'design_request', 'blocker', 'swap_request'] as const
export type DialogKey = (typeof DIALOG_KEYS)[number]

/** The page of one order, by its name. */
export const orderPath = (order: string): string => `${ORDERS_PATH}/${encodeURIComponent(order)}`

export type OrderLinkOptions = { discussion?: boolean } & Partial<Record<DialogKey, string | null>>

/**
 * A link to an order from another screen: `discussion` opens it on the thread, as a link from the bell does; a dialog
 * key opens the dialog that works that record, on the page of its order.
 */
export function orderLink(order: string, options: OrderLinkOptions = {}): string {
  const params = new URLSearchParams()
  if (options.discussion) params.set('panel', 'discussion')
  for (const key of DIALOG_KEYS) {
    const value = options[key]
    if (value) params.set(key, value)
  }
  const text = params.toString()
  return `${orderPath(order)}${text ? `?${text}` : ''}`
}
