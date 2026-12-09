import { render } from '@testing-library/react'
import { NuqsAdapter } from 'nuqs/adapters/react-router/v7'
import type { ReactElement } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import { SessionProvider } from '../layout/session-context'
import type { Query } from '../lib/frappe-core'
import type { Session } from '../lib/session'
import { bootOf, bootState } from './boot-support'

/** A query the way a screen reads it: data, not loading, no error, online. */
export function query<T>(data: T | null, extra: Partial<Query<T>> = {}): Query<T> {
  return { data, loading: false, error: null, offline: false, reload: vi.fn(), ...extra }
}

/** Sets the width the media queries of the screens see: 1440 for a computer, 390 for a phone. */
export function mockViewport(width: number): void {
  vi.stubGlobal('matchMedia', (q: string) => {
    const max = /max-width:\s*(\d+)px/.exec(q)?.[1]
    return { matches: max ? width <= Number(max) : false, media: q, addEventListener: () => undefined, removeEventListener: () => undefined }
  })
}

/**
 * Renders `element` at `path` under the real router and nuqs, signed in as a person with `roles`, the way a shared link
 * opens it. A file that mocks `@/lib/frappe` with `withBoot` gets that person's boot (`bootOf(roles)`).
 */
export function renderAt(url: string, path: string, element: ReactElement, roles: string[]) {
  bootState.boot = bootOf(roles)
  bootState.pending = false
  window.history.pushState({}, '', url)
  const session: Session = { user: 'a@example.test', full_name: 'A', roles }
  return render(
    <BrowserRouter>
      <NuqsAdapter>
        <SessionProvider value={session}>
          <Routes>
            <Route path={path} element={element} />
          </Routes>
        </SessionProvider>
      </NuqsAdapter>
    </BrowserRouter>,
  )
}
