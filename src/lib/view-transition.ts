// The last input decides whether a change is driven by the keyboard.
let byKeyboard = false
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', () => (byKeyboard = true), true)
  document.addEventListener('pointerdown', () => (byKeyboard = false), true)
}

/** True for a person who asks the system for less motion. */
export const prefersReducedMotion = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** The `behavior` of a programmatic scroll: smooth, or at once for a person who asks for less motion. */
export const scrollBehavior = (): ScrollBehavior => (prefersReducedMotion() ? 'auto' : 'smooth')

/**
 * Runs `update` inside a View Transition, so the board cross-fades between two views or two sets of filters. It runs a
 * plain `update()` where the browser has no View Transitions, for a person who asks for less motion, and when the last
 * input was a key: a keyboard-driven change is applied at once.
 */
export function withViewTransition(update: () => Promise<unknown> | void): void {
  if (byKeyboard || !('startViewTransition' in document) || prefersReducedMotion()) {
    void update()
    return
  }
  document.startViewTransition(update)
}
