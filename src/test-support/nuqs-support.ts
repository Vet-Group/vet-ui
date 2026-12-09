import { cleanup } from '@testing-library/react'

/**
 * nuqs shows a new value to the page at once and writes the address on its own rate-limited flush (a timer of about
 * 50 ms). A test that ends before that timer fires leaves it to run after jsdom is torn down, where `location` no longer
 * exists and vitest reports an unhandled error. Waiting one flush before cleanup lets the queue drain inside the environment.
 */
export async function settleThenCleanup(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 80))
  cleanup()
}
