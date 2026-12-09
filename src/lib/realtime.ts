import { useFrappeEventListener } from 'frappe-react-sdk'
import { useCallback, useEffect, useRef, useState } from 'react'
import { tabHidden } from './tab'

/**
 * Sent by the server after a line changed state (vet_fulfillment/transition.py). It carries nothing: no
 * order, line or state. A screen that hears it reads its data again through the API, which checks
 * permission and store scope, so the socket can never show anyone something they may not read (FE-05).
 */
export const LINE_CHANGED = 'vet_line_changed'
/**
 * Sent to one person when a notice about an order is written for them (vet_workspace/notifications.py). It carries
 * nothing: the bell reads again through the API, which answers inside the person's stores.
 */
export const NOTIFICATION = 'vet_notification'
/** A burst of events (a wave moving a thousand lines) causes one read, this long after the last one. */
export const DEBOUNCE_MS = 2000
/**
 * The least time between two reads an announcement causes in one tab. The event goes to everyone and says nothing, so
 * every open tab reads again at each change anywhere: without a limit the server's load is events × tabs × queries.
 */
export const SCREEN_GAP_MS = 30_000
/** The same for the record a person has open, whose queries are light and whose finished check they wait to see. */
export const OPEN_RECORD_GAP_MS = 10_000

/**
 * Turns "the server announced something" into at most one `read` per `gapMs`: `settleMs` after the last event of a burst,
 * or `gapMs` after the first event when they never stop, so a stream of events cannot starve the screen. A hidden tab reads
 * nothing; it remembers that it missed something and reads when it is shown again.
 */
export function useLimitedRead(read: () => void, settleMs: number, gapMs: number): () => void {
  const latest = useRef(read)
  useEffect(() => {
    latest.current = read
  })
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const firstHeard = useRef<number | null>(null)
  const lastRead = useRef(Number.NEGATIVE_INFINITY)
  const missed = useRef(false)

  const heard = useCallback(() => {
    if (tabHidden()) {
      missed.current = true
      return
    }
    const now = Date.now()
    firstHeard.current ??= now
    const at = Math.max(lastRead.current + gapMs, Math.min(now + settleMs, firstHeard.current + gapMs))
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      timer.current = null
      firstHeard.current = null
      if (tabHidden()) {
        missed.current = true
        return
      }
      lastRead.current = Date.now()
      latest.current()
    }, at - now)
  }, [settleMs, gapMs])

  useEffect(() => {
    const onVisibility = () => {
      if (tabHidden() || !missed.current) return
      missed.current = false
      heard()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      if (timer.current) clearTimeout(timer.current)
    }
  }, [heard])

  return heard
}

export interface ChangeSignal {
  /** Something changed while the screen was busy and has not been read yet: show "Có thay đổi, bấm để làm mới". */
  pending: boolean
  /** When the screen last read its data (mount, refresh or realtime). */
  updatedAt: Date
  /** The manual "Làm mới": read now and clear `pending`. */
  refreshNow: () => void
}

/**
 * Re-reads `refresh` shortly after the server announces a change. While `busy` (a record open in the panel,
 * rows selected) nothing moves under the person's hands: the change is only flagged, and `refreshNow` applies it.
 * Screens call this with the reload of their own SWR keys; `asked` is true when the person asked for the read
 * ("Làm mới"), false when the server's announcement caused it.
 */
export function useChangeSignal({ busy, refresh }: { busy: boolean; refresh: (asked: boolean) => void }): ChangeSignal {
  const [pending, setPending] = useState(false)
  const [updatedAt, setUpdatedAt] = useState(() => new Date())
  // Read at fire time, so a change of `busy` or `refresh` during the delay is honoured.
  const latest = useRef({ busy, refresh })
  useEffect(() => {
    latest.current = { busy, refresh }
  })

  const read = useCallback((asked: boolean) => {
    latest.current.refresh(asked)
    setPending(false)
    setUpdatedAt(new Date())
  }, [])
  const refreshNow = useCallback(() => read(true), [read])

  const heard = useLimitedRead(
    () => {
      if (latest.current.busy) setPending(true)
      else read(false)
    },
    DEBOUNCE_MS,
    SCREEN_GAP_MS,
  )
  useAnnouncement(LINE_CHANGED, heard)

  return { pending, updatedAt, refreshNow }
}

/** A burst of notices to one person causes one read, this long after the last one. */
const NOTICE_DEBOUNCE_MS = 1000

/** Calls `onNotice` shortly after the server says new notices exist for this person. */
export function useNotificationSignal(onNotice: () => void): void {
  useAnnouncement(NOTIFICATION, useLimitedRead(onNotice, NOTICE_DEBOUNCE_MS, OPEN_RECORD_GAP_MS))
}

/**
 * The SDK's `useFrappeEventListener` removes every listener of an event when any one component using it re-renders
 * or unmounts, so a screen cannot hear an event through it while another also does. One bridge per event, mounted
 * once, holds the only SDK listener and hands the event to every screen that subscribed here.
 */
const subscribers = new Map<string, Set<() => void>>()

/** The screens subscribed to `event`, a set made the first time anyone asks. */
function subscribersOf(event: string): Set<() => void> {
  let set = subscribers.get(event)
  if (!set) subscribers.set(event, (set = new Set()))
  return set
}

/** Hands `event` to each subscribed screen; what its bridge calls when the server sends it. */
function dispatch(event: string): void {
  subscribersOf(event).forEach((subscriber) => subscriber())
}

/** Hands the event to each subscribed screen; what the bridge calls when the server announces a change. */
export function dispatchLineChanged(): void {
  dispatch(LINE_CHANGED)
}

/** Hands the event to each subscribed screen; what the bridge calls when the server says new notices exist. */
export function dispatchNotification(): void {
  dispatch(NOTIFICATION)
}

/**
 * A socket that dropped and came back (a deploy, a restarted realtime server, a proxy closing an idle connection) did not
 * hear what was announced meanwhile: every subscribed screen hears each event once, through its own limited read.
 */
export function dispatchMissed(): void {
  subscribers.forEach((set) => set.forEach((subscriber) => subscriber()))
}

/** Runs `handler` (the latest one) each time the server sends `event`. */
export function useAnnouncement(event: string, handler: () => void): void {
  const latest = useRef(handler)
  useEffect(() => {
    latest.current = handler
  })
  useEffect(() => {
    const subscriber = () => latest.current()
    subscribersOf(event).add(subscriber)
    return () => {
      subscribersOf(event).delete(subscriber)
    }
  }, [event])
}

/**
 * The one SDK listener of `event`, which hands it to every screen subscribed with `useAnnouncement`: mount it once per
 * event, inside the socket's provider.
 */
export function useAnnouncementBridge(event: string): void {
  const onEvent = useCallback(() => dispatch(event), [event])
  useFrappeEventListener(event, onEvent)
}

/** The one SDK listener of `LINE_CHANGED`; render it once, inside the socket's provider. */
export function LineChangedBridge(): null {
  useAnnouncementBridge(LINE_CHANGED)
  return null
}

/** The one SDK listener of `NOTIFICATION`; render it once, inside the socket's provider. */
export function NotificationBridge(): null {
  useAnnouncementBridge(NOTIFICATION)
  return null
}

/** A burst of events causes one read of an open record this long after the last one. */
const OPEN_RECORD_DEBOUNCE_MS = 1000

/**
 * Calls `onChange` shortly after the server announces a change, whatever the screen is doing: for the record the
 * person has open (an order, the files of an item), which must show a finished check or re-resolve without a manual
 * refresh. It reads through the API, so the announcement still carries nothing.
 */
export function useLineChanged(onChange: () => void): void {
  useAnnouncement(LINE_CHANGED, useLimitedRead(onChange, OPEN_RECORD_DEBOUNCE_MS, OPEN_RECORD_GAP_MS))
}
