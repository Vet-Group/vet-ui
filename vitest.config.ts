import { defineConfig } from 'vitest/config'

export default defineConfig({
  // The shared runner runs several jobs at once: a test that renders a long table with user events takes 5-9 s there.
  test: { environment: 'node', include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'], testTimeout: 15_000, setupFiles: ['test/vitest-setup.ts'] },
})
