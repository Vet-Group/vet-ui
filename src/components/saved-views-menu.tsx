import { Bookmark, Check } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../layout/session-context'
import { cn } from '../lib/cn'
import type { UiError } from '../lib/errors'
import { ErrorNotice } from './error-notice'
import { Button } from './ui/button'
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter } from './ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { Field, Input } from './ui/field'
import {
  NO_PARAMS,
  filtersOf,
  sameFilters,
  useDeleteView,
  useSavedViews,
  useSaveView,
  useSetDefaultView,
  useSharedDefault,
  viewSearch,
  type SavedView,
  type ViewList,
} from '../lib/saved-views'

const MAX_TITLE = 60

/**
 * The filters of a list write the address without telling the router (nuqs, shallow), so the browser's address is the
 * truth while it shows the router's page; the router's own address is read only where the two differ (a router in memory).
 */
function addressSearch(location: { pathname: string; search: string }): string {
  return window.location.pathname.endsWith(location.pathname) ? window.location.search : location.search
}

type Step = { kind: 'save' } | { kind: 'default' } | { kind: 'delete'; view: SavedView } | { kind: 'clear'; view: SavedView }

const TITLES: Record<Step['kind'], string> = {
  save: 'Lưu bộ lọc',
  default: 'Đặt bộ lọc mặc định của công ty',
  delete: 'Xoá bộ lọc',
  clear: 'Bỏ bộ lọc mặc định của công ty',
}

/**
 * "Bộ lọc đã lưu" of a list whose filters live in the address: apply one of the person's views or the company default,
 * save the filters in force as a view of one's own, delete one's own view, and for an Operations Lead set or remove the
 * company default. The default is applied once on first use (`useSharedDefault`); `skipDefault` says the screen already
 * remembers a choice of the person, or shows a record over the list. `fixedParams` names the params of the list that the
 * address always holds where the menu shows, such as the tab: alone they do not keep the default away, and a view that
 * has no value for one leaves it as it is.
 */
export function SavedViewsMenu({ list, skipDefault = false, fixedParams = NO_PARAMS }: { list: ViewList; skipDefault?: boolean; fixedParams?: readonly string[] }) {
  const session = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const read = useSavedViews(list)
  const data = read.data
  useSharedDefault(list, session.user, data, skipDefault, fixedParams)
  const save = useSaveView()
  const setDefault = useSetDefaultView()
  const remove = useDeleteView()
  const [step, setStep] = useState<Step | null>(null)
  const [title, setTitle] = useState('')
  const [error, setError] = useState<UiError | null>(null)
  // Opening the menu renders it again, so it reads the filters in force at that moment.
  const [menuOpen, setMenuOpen] = useState(false)

  if (!data) return null
  const current = filtersOf(addressSearch(location), data.params)
  const isCurrent = (view: SavedView) => current !== '' && sameFilters(viewSearch(view.query, current, fixedParams), current)
  const activeOwn = data.views.find(isCurrent) ?? null
  const active = activeOwn ?? (data.default && isCurrent(data.default) ? data.default : null)
  const busy = save.busy || setDefault.busy || remove.busy

  const apply = (view: SavedView) => navigate({ pathname: location.pathname, search: viewSearch(view.query, addressSearch(location), fixedParams) })
  const open = (next: Step) => {
    setError(null)
    setTitle(next.kind === 'default' ? (data.default?.title ?? '') : '')
    setStep(next)
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!step) return
    setError(null)
    try {
      if (step.kind === 'save') await save.run({ list_key: list, title, query: current })
      else if (step.kind === 'default') await setDefault.run({ list_key: list, title, query: current })
      else await remove.run({ name: step.view.name })
      read.reload()
      setStep(null)
    } catch (failure) {
      setError(failure as UiError)
    }
  }

  const item = (view: SavedView) => (
    <DropdownMenuItem key={view.name} onSelect={() => apply(view)} className="justify-between gap-2">
      <span className="min-w-0 truncate">{view.title}</span>
      {isCurrent(view) ? <Check className="size-4 shrink-0" aria-label="Đang dùng" /> : null}
    </DropdownMenuItem>
  )
  const asks = step?.kind === 'save' || step?.kind === 'default'

  return (
    <>
      <DropdownMenu modal={false} open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button size="sm" aria-label={active ? `Bộ lọc đã lưu: ${active.title}` : 'Bộ lọc đã lưu'} className="max-w-[240px] mobile:px-3">
            <Bookmark className="size-4 shrink-0" aria-hidden />
            {/* A phone shows the icon alone until a view is in force: its name says what the list holds. */}
            <span className={cn('min-w-0 truncate', !active && 'mobile:sr-only')}>{active ? active.title : 'Bộ lọc đã lưu'}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[280px]">
          {data.default ? (
            <>
              <DropdownMenuLabel>Mặc định của công ty</DropdownMenuLabel>
              {item(data.default)}
              <DropdownMenuSeparator />
            </>
          ) : null}
          <DropdownMenuLabel>Của bạn</DropdownMenuLabel>
          {data.views.length ? data.views.map(item) : <p className="m-0 px-2.5 py-1.5 text-xs leading-4 text-secondary">Chưa lưu bộ lọc nào.</p>}
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={!current} onSelect={() => open({ kind: 'save' })}>
            Lưu bộ lọc đang chọn…
          </DropdownMenuItem>
          {activeOwn ? (
            <DropdownMenuItem className="text-danger-strong" onSelect={() => open({ kind: 'delete', view: activeOwn })}>
              Xoá bộ lọc «{activeOwn.title}»…
            </DropdownMenuItem>
          ) : null}
          {data.can_share ? (
            <DropdownMenuItem disabled={!current} onSelect={() => open({ kind: 'default' })}>
              Đặt làm mặc định của công ty…
            </DropdownMenuItem>
          ) : null}
          {data.can_share && data.default ? (
            <DropdownMenuItem className="text-danger-strong" onSelect={() => data.default && open({ kind: 'clear', view: data.default })}>
              Bỏ mặc định của công ty…
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={step !== null} onOpenChange={(next) => (next ? null : setStep(null))}>
        {step ? (
          <DialogContent title={TITLES[step.kind]}>
            <form onSubmit={(event) => void submit(event)}>
              <DialogBody className="flex flex-col gap-3">
                {asks ? (
                  <Field label="Tên bộ lọc">
                    <Input value={title} maxLength={MAX_TITLE} required autoFocus onChange={(event) => setTitle(event.target.value)} />
                  </Field>
                ) : (
                  <p className="m-0 text-sm">{step.kind === 'delete' ? `Xoá bộ lọc «${step.view.title}»?` : `Bỏ «${step.view.title}» khỏi mặc định của công ty?`}</p>
                )}
                {step.kind === 'default' ? (
                  <p className="m-0 text-sm text-secondary">Người chưa chọn bộ lọc nào sẽ thấy bộ lọc này khi mở danh sách lần đầu.</p>
                ) : null}
                {error ? <ErrorNotice error={error} /> : null}
              </DialogBody>
              <DialogFooter>
                <DialogClose asChild>
                  <Button>Huỷ</Button>
                </DialogClose>
                <Button type="submit" variant={asks ? 'primary' : 'danger'} disabled={busy || (asks && !title.trim())}>
                  {asks ? 'Lưu' : step.kind === 'delete' ? 'Xoá' : 'Bỏ mặc định'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        ) : null}
      </Dialog>
    </>
  )
}
