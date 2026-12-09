import { vi } from 'vitest'

// Each test renders the real list and page in jsdom, a few hundred ms idle and several seconds when the CPU is
// shared, so the 5 s default of a test measures the machine. Only a hang reaches this limit. (The wait of findBy*
// and waitFor is raised for every file in vitest-setup.ts.)
const TEST_TIMEOUT_MS = 30_000

/** Call once at the top of a test file that renders the real screens. */
export function allowForLoadedMachine() {
  vi.setConfig({ testTimeout: TEST_TIMEOUT_MS })
}
