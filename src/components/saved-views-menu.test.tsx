// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SessionProvider } from '../layout/session-context'
import type { Query } from '../lib/frappe-core'
import { defaultSeen, filtersOf, sameFilters, type SavedViews } from '../lib/saved-views'
import { SavedViewsMenu } from './saved-views-menu'

const save = vi.fn()
const setDefault = vi.fn()
const remove = vi.fn()
const reload = vi.fn()
let answer: SavedViews

vi.mock('../lib/saved-views', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/saved-views')>()),
  useSavedViews: (): Query<SavedViews> => ({ data: answer, loading: false, error: null, offline: false, reload }),
  useSaveView: () => ({ run: save, busy: false }),
  useSetDefaultView: () => ({ run: setDefault, busy: false }),
  useDeleteView: () => ({ run: remove, busy: false }),
}))

const USER = 'staff@example.test'
const PARAMS = ['chip', 'supplier', 'store']
const MINE = { name: 'v1', title: 'Nhà A', query: 'supplier=A&chip=all' }
const SHARED = { name: 'orders:default', title: 'Đang mở', query: 'chip=open' }

let where = ''
function Where() {
  const { search } = useLocation()
  useEffect(() => {
    where = search
  }, [search])
  return null
}

const show = (url = '/fulfillment/orders', { skipDefault = false, fixedParams }: { skipDefault?: boolean; fixedParams?: readonly string[] } = {}) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <SessionProvider value={{ user: USER, full_name: 'Staff', roles: [] }}>
        <SavedViewsMenu list="orders" skipDefault={skipDefault} fixedParams={fixedParams} />
        <Where />
      </SessionProvider>
    </MemoryRouter>,
  )

const openMenu = async () => {
  await userEvent.click(screen.getByRole('button', { name: /^Bộ lọc đã lưu/ }))
  return screen.getByRole('menu')
}

beforeEach(() => {
  answer = { views: [MINE], default: SHARED, can_share: false, params: PARAMS }
  window.localStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('filters of an address', () => {
  it('keeps only the filters of the list, without empty values', () => {
    expect(filtersOf('?chip=open&q=mail@example.com&page=2&supplier=&store=S', PARAMS)).toBe('chip=open&store=S')
    expect(filtersOf('', PARAMS)).toBe('')
  })

  it('compares filters whatever their order or encoding', () => {
    expect(sameFilters('a=1&b=x%20y', 'b=x+y&a=1')).toBe(true)
    expect(sameFilters('a=1', 'a=2')).toBe(false)
  })
})

describe('the company default on first use', () => {
  it('is applied once to a list opened with no filter, in place of the address', async () => {
    show()
    await waitFor(() => expect(where).toBe('?chip=open'))
    expect(defaultSeen('orders', USER)).toBe(true)
    cleanup()
    show()
    expect(where).toBe('')
  })

  it('leaves an address with filters, or a remembered choice, as it is', () => {
    show('/fulfillment/orders?supplier=B')
    expect(where).toBe('?supplier=B')
    cleanup()
    show('/fulfillment/orders', { skipDefault: true })
    expect(where).toBe('')
    expect(defaultSeen('orders', USER)).toBe(false)
  })

  it('treats a search alone as no filter', () => {
    show('/fulfillment/orders?q=VO-1')
    expect(where).toBe('?chip=open')
  })

  it('is applied over the param that only names the tab of the screen, and not over a filter beside it', () => {
    answer = { ...answer, params: ['tab', ...PARAMS], default: { ...SHARED, query: 'tab=money&chip=open' } }
    show('/fulfillment/orders?tab=money')
    expect(where).toBe('?tab=money')
    cleanup()
    show('/fulfillment/orders?tab=money&supplier=B', { fixedParams: ['tab'] })
    expect(where).toBe('?tab=money&supplier=B')
    cleanup()
    show('/fulfillment/orders?tab=money', { fixedParams: ['tab'] })
    expect(where).toBe('?tab=money&chip=open')
  })
})

describe('the menu', () => {
  it('applies a view and names the one in force', async () => {
    show('/fulfillment/orders?chip=all&supplier=A')
    expect(screen.getByRole('button', { name: 'Bộ lọc đã lưu: Nhà A' })).toBeTruthy()
    const menu = await openMenu()
    await userEvent.click(within(menu).getByRole('menuitem', { name: 'Đang mở' }))
    expect(where).toBe('?chip=open')
  })

  it('keeps the tab of the screen when a view has no value for it', async () => {
    answer = { ...answer, params: ['tab', ...PARAMS], default: null }
    show('/fulfillment/orders?tab=money&chip=open', { fixedParams: ['tab'] })
    await userEvent.click(within(await openMenu()).getByRole('menuitem', { name: 'Nhà A' }))
    expect(where).toBe('?supplier=A&chip=all&tab=money')
    expect(screen.getByRole('button', { name: /^Bộ lọc đã lưu.*Nhà A/ })).toBeTruthy()
    cleanup()
    answer = { ...answer, views: [], default: SHARED }
    show('/fulfillment/orders?tab=money', { fixedParams: ['tab'] })
    expect(where).toBe('?chip=open&tab=money')
  })

  it('names the view in force on a phone too, and is an icon alone when none is', () => {
    const { unmount } = show('/fulfillment/orders?chip=all&supplier=A')
    expect(screen.getByText('Nhà A').className).not.toContain('sr-only')
    unmount()
    show('/fulfillment/orders?chip=other')
    expect(screen.getByText('Bộ lọc đã lưu').className).toContain('mobile:sr-only')
  })

  it('saves the filters in force as a view of the person, without the search or the page', async () => {
    save.mockResolvedValue({ name: 'v2', title: 'Mới', query: 'store=S' })
    show('/fulfillment/orders?store=S&q=x&page=3')
    await userEvent.click(within(await openMenu()).getByRole('menuitem', { name: 'Lưu bộ lọc đang chọn…' }))
    await userEvent.type(screen.getByLabelText('Tên bộ lọc'), 'Mới')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(save).toHaveBeenCalledWith({ list_key: 'orders', title: 'Mới', query: 'store=S' })
    expect(reload).toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('saves the filters chosen on the page, which change the address without telling the router', async () => {
    window.localStorage.setItem(`vet.views.default-seen:orders:${USER}`, '1')
    save.mockResolvedValue({ name: 'v2', title: 'Mới', query: 'supplier=B' })
    window.history.replaceState(null, '', '/fulfillment/orders')
    try {
      show()
      window.history.replaceState(null, '', '/fulfillment/orders?supplier=B&q=x')
      await userEvent.click(within(await openMenu()).getByRole('menuitem', { name: 'Lưu bộ lọc đang chọn…' }))
      await userEvent.type(screen.getByLabelText('Tên bộ lọc'), 'Mới')
      await userEvent.click(screen.getByRole('button', { name: 'Lưu' }))
      expect(save).toHaveBeenCalledWith({ list_key: 'orders', title: 'Mới', query: 'supplier=B' })
    } finally {
      window.history.replaceState(null, '', '/')
    }
  })

  it('cannot save when no filter is chosen', async () => {
    window.localStorage.setItem(`vet.views.default-seen:orders:${USER}`, '1')
    show()
    const item = within(await openMenu()).getByRole('menuitem', { name: 'Lưu bộ lọc đang chọn…' })
    expect(item.getAttribute('aria-disabled')).toBe('true')
  })

  it('deletes the person’s own view in force after asking', async () => {
    remove.mockResolvedValue({ deleted: 'v1' })
    show('/fulfillment/orders?supplier=A&chip=all')
    await userEvent.click(within(await openMenu()).getByRole('menuitem', { name: 'Xoá bộ lọc «Nhà A»…' }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Xoá' }))
    expect(remove).toHaveBeenCalledWith({ name: 'v1' })
  })

  it('shows the server’s refusal in the dialog', async () => {
    save.mockRejectedValue({ kind: 'server', title: 'Không lưu được', detail: 'Bộ lọc có tham số không lưu được.' })
    show('/fulfillment/orders?store=S')
    await userEvent.click(within(await openMenu()).getByRole('menuitem', { name: 'Lưu bộ lọc đang chọn…' }))
    await userEvent.type(screen.getByLabelText('Tên bộ lọc'), 'X')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(within(screen.getByRole('dialog')).getByText('Bộ lọc có tham số không lưu được.')).toBeTruthy()
  })

  it('offers the company default only to an Operations Lead', async () => {
    show('/fulfillment/orders?store=S')
    let menu = await openMenu()
    expect(within(menu).queryByRole('menuitem', { name: 'Đặt làm mặc định của công ty…' })).toBeNull()
    expect(within(menu).queryByRole('menuitem', { name: 'Bỏ mặc định của công ty…' })).toBeNull()
    cleanup()
    answer = { ...answer, can_share: true }
    setDefault.mockResolvedValue(SHARED)
    show('/fulfillment/orders?store=S')
    menu = await openMenu()
    expect(within(menu).getByRole('menuitem', { name: 'Bỏ mặc định của công ty…' })).toBeTruthy()
    await userEvent.click(within(menu).getByRole('menuitem', { name: 'Đặt làm mặc định của công ty…' }))
    const name = screen.getByLabelText('Tên bộ lọc') as HTMLInputElement
    expect(name.value).toBe('Đang mở')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(setDefault).toHaveBeenCalledWith({ list_key: 'orders', title: 'Đang mở', query: 'store=S' })
  })
})
