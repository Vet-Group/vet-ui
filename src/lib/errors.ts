/** Turns what the SDK throws into something a screen can show: status, plain-language title, server detail (UX-06). */

export type UiErrorKind = 'offline' | 'session' | 'permission' | 'server'

export interface UiError {
  kind: UiErrorKind
  /** HTTP status; 0 when the request got no response at all. */
  status: number
  title: string
  /** What the server said, without markup; null when it said nothing useful. */
  detail: string | null
  /**
   * Set on the failure of a write only (`useMutation`): false when it was refused before it left, the browser being
   * offline, true when it was sent. A read has none.
   */
  sent?: boolean
}

/** A write that was sent and got no answer (the connection dropped, a gateway gave up): it may have been done all the same. */
export const isOutcomeUnknown = ({ kind, status, sent }: UiError): boolean => sent === true && (kind === 'offline' || [502, 503, 504].includes(status))

interface SdkError {
  httpStatus?: number
  message?: string
  exc_type?: string
  _server_messages?: string
  /** Frappe sets this in the body when a cleared cache dropped the person back to Guest. */
  session_expired?: unknown
}

const TAGS = /<[^>]*>/g

/** Frappe packs messages as a JSON list of JSON strings, each with a `message` that may hold HTML. */
export function serverMessages(raw: string | undefined): string[] {
  if (!raw) return []
  try {
    const outer: unknown = JSON.parse(raw)
    if (!Array.isArray(outer)) return []
    return outer.flatMap((item) => {
      try {
        const parsed: unknown = typeof item === 'string' ? JSON.parse(item) : item
        const message = (parsed as { message?: unknown } | null)?.message
        return typeof message === 'string' ? [message.replace(TAGS, ' ').replace(/\s+/g, ' ').trim()] : []
      } catch {
        return []
      }
    })
  } catch {
    return []
  }
}

/** The SDK's own English line says nothing to a person; anything else is kept. */
const plainMessage = (message: string | undefined): string | null =>
  message && !/^(there was an error|internal server error|failed to fetch|bad gateway|service unavailable)/i.test(message.trim()) ? message : null

export function toUiError(error: unknown, online: boolean = navigator.onLine): UiError {
  const sdk = (typeof error === 'object' && error !== null ? error : {}) as SdkError
  const status = typeof sdk.httpStatus === 'number' ? sdk.httpStatus : 0
  const detail = serverMessages(sdk._server_messages).join(' ') || null
  if (status === 0 || !online) {
    return { kind: 'offline', status, title: 'Không có kết nối tới máy chủ', detail: null }
  }
  // After a cache clear Frappe answers a Guest with 403, not 401; only these two marks tell it from a real refusal.
  const expired = status === 403 && (Boolean(sdk.session_expired) || (detail?.includes('Login to access') ?? false))
  if (status === 401 || expired) {
    return { kind: 'session', status, title: 'Phiên đăng nhập đã hết hạn', detail }
  }
  if (status === 403) {
    return { kind: 'permission', status, title: 'Bạn không có quyền thực hiện việc này', detail }
  }
  // 417 and 409 with a message are the server refusing by a business rule, not breaking.
  if (detail && (status === 417 || status === 409)) return { kind: 'server', status, title: 'Chưa thực hiện được', detail }
  return { kind: 'server', status, title: 'Máy chủ báo lỗi', detail: detail ?? plainMessage(sdk.message) }
}
