import { useEffect, useEffectEvent } from 'react'
import { ActionToast } from './action-toast'

/** How long "đã xong" stays (V5.1 TN-08). */
export const SUCCESS_MS = 4000
/** A message longer than this says more than "đã xong" (what still waits, what to do next): it stays until closed. */
const LONG = 90

/** "Đã xong" after an action, at the foot of the screen: it goes away by itself after four seconds. */
export function SuccessToast({ text, onClose }: { text: string | null; onClose: () => void }) {
  const close = useEffectEvent(onClose)
  useEffect(() => {
    if (!text || text.length > LONG) return
    const timer = setTimeout(() => close(), SUCCESS_MS)
    return () => clearTimeout(timer)
  }, [text])
  return <ActionToast toast={text ? { id: 0, text } : null} onNext={onClose} onClose={onClose} />
}
