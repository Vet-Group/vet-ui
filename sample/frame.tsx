import { Bell, ChevronRight, ClipboardList, Home, LayoutGrid, MessageSquareText, Moon, PanelLeft, Search, ShoppingCart, Sun, UserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { MENU } from '@sample/menu'
import { BottomBar, bottomEntryClass, Button, cn, Count, initials, Kbd, personColours, Tooltip, TopBar } from '../src'

const ENTRY = 'flex min-h-(--vet-nav-item-h) min-w-0 items-center gap-2.5 rounded-control px-3 text-sm text-fg hover:bg-selected hover:no-underline'

export type View = 'orders' | 'home' | 'elements'
export type Theme = 'light' | 'dark'

const stop = (event: { preventDefault: () => void }) => event.preventDefault()

/** A person as two letters on their own colour. */
export function Face({ name, small = false }: { name: string; small?: boolean }) {
  const { color, background } = personColours(`${name}@example.test`)
  return (
    <span aria-hidden style={{ color, background }} className={cn('grid shrink-0 place-items-center rounded-pill text-xs font-semibold', small ? 'size-6' : 'size-8')}>
      {initials(name)}
    </span>
  )
}

/** The menu: what everyone has, the areas, the screens of the area in view, the account. The open entry is the red one. */
export function Menu({ at, className, onGo }: { at: string; className?: string; onGo?: (view: View) => void }) {
  const go = (label: string) => (event: { preventDefault: () => void }) => {
    stop(event)
    if (label === 'Trang chủ') onGo?.('home')
    if (label === 'Đơn hàng') onGo?.('orders')
  }
  return (
    <aside aria-label="Menu chính" className={cn('vet-nav sticky top-0 flex h-screen w-sidebar shrink-0 flex-col overflow-hidden mobile:hidden', className)}>
        <div className="flex h-topbar shrink-0 items-center gap-2.5 px-4">
          <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-md bg-primary text-sm font-bold text-on-accent">V</span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-base font-bold text-heading">{MENU.brand}</span>
            <span className="block text-xs text-secondary">{MENU.group}</span>
          </span>
          <PanelLeft className="size-4 text-secondary" aria-hidden />
        </div>
        <nav aria-label="Menu chính" className="flex min-h-0 flex-1">
      <ul aria-label="Phòng ban" className="m-0 flex w-[84px] shrink-0 list-none flex-col gap-1 overflow-y-auto p-1.5">
        {MENU.areas.map(({ label, icon: Icon, series }) => (
          <li key={label}>
            <a
              href="#"
              onClick={stop}
              aria-current={label === MENU.area ? 'true' : undefined}
              data-hue={series}
              className={cn('flex min-h-13 flex-col items-center justify-center gap-1 rounded-control px-1 text-center text-xs text-fg hover:bg-selected hover:no-underline', label === MENU.area && 'bg-selected font-semibold text-heading')}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </a>
          </li>
        ))}
      </ul>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 overflow-y-auto p-1.5">
        {MENU.commons.map(({ label, icon: Icon, count }) => (
          <a key={label} href="#" onClick={go(label)} aria-current={label === at ? 'page' : undefined} className={ENTRY}>
            <Icon className="size-5 shrink-0 text-secondary" aria-hidden />
            <span className="flex-1">{label}</span>
            {count ? <Count value={count} of="việc" /> : null}
          </a>
        ))}
        <p className="m-0 px-3 pt-4 pb-1 text-sm font-semibold text-heading">{MENU.area}</p>
        {MENU.screens.map(({ label, heading }) => (
          <div key={label}>
            {heading ? <p className="m-0 px-3 pt-3 pb-1 text-xs font-semibold text-secondary">{heading}</p> : null}
            <a href="#" onClick={go(label)} aria-current={label === at ? 'page' : undefined} className={ENTRY}>
              {label}
            </a>
          </div>
        ))}
      </div>
      </nav>

        <div className="flex shrink-0 flex-col gap-1 p-2">
          <a href="#" onClick={stop} className={ENTRY}>
            <MessageSquareText className="size-5 text-secondary" aria-hidden />
            {MENU.foot}
          </a>
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <Face name="Người Mẫu" />
            <span className="min-w-0 flex-1 text-xs">
              <span className="block truncate text-sm font-semibold text-heading">Người Mẫu</span>
              <span className="block truncate text-secondary">mau@example.test</span>
            </span>
          </div>
        </div>
    </aside>
  )
}

export function Top({ path, theme, onTheme }: { path: string[]; theme: Theme; onTheme: (next: Theme) => void }) {
  return (
    <TopBar className="mobile:sticky mobile:top-0 mobile:z-20">
      <nav aria-label="Vị trí" className="min-w-0 flex-1">
        <ol className="m-0 flex min-w-0 list-none items-center gap-1.5 p-0 text-sm text-secondary">
          {path.map((word, at) => (
            <li key={word} aria-current={at === path.length - 1 ? 'location' : undefined} className={cn('flex items-center gap-1.5 truncate', at === path.length - 1 && 'font-semibold text-heading')}>
              {at ? <ChevronRight className="size-4 shrink-0 text-icon" aria-hidden /> : null}
              {word}
            </li>
          ))}
        </ol>
      </nav>
      <Button className="w-64 justify-start text-secondary mobile:hidden">
        <Search className="size-4" aria-hidden />
        Tìm màn, mã đơn
        <Kbd className="ml-auto">Ctrl K</Kbd>
      </Button>
      <Tooltip text="Thông báo">
        <Button variant="ghost" size="icon" aria-label="Thông báo">
          <Bell className="size-5" aria-hidden />
        </Button>
      </Tooltip>
      <Tooltip text={theme === 'dark' ? 'Nền sáng' : 'Nền tối'}>
        <Button variant="ghost" size="icon" aria-label={theme === 'dark' ? 'Nền sáng' : 'Nền tối'} onClick={() => onTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
        </Button>
      </Tooltip>
    </TopBar>
  )
}

export function Foot({ at, onGo, className }: { at: string; onGo?: (view: View) => void; className?: string }) {
  const entries = [
    { label: 'Trang chủ', icon: Home, view: 'home' as const },
    { label: 'Công việc', icon: ClipboardList, count: 16 },
    { label: 'Đơn hàng', icon: ShoppingCart, view: 'orders' as const },
    { label: 'Không gian', icon: LayoutGrid },
    { label: 'Tài khoản', icon: UserRound },
  ]
  return (
    <BottomBar aria-label="Thanh dưới" className={className}>
      {entries.map(({ label, icon: Icon, count, view }) => (
        <a
          key={label}
          href="#"
          aria-current={label === at ? 'page' : undefined}
          className={bottomEntryClass}
          onClick={(event) => {
            stop(event)
            if (view) onGo?.(view)
          }}
        >
          <span className="relative">
            <Icon className="size-5" aria-hidden />
            {count ? <Count value={count} of="việc" className="absolute -top-2 left-3" /> : null}
          </span>
          {label}
        </a>
      ))}
    </BottomBar>
  )
}

/** The whole window: the menu, the bar over the page, the page, the bar at the foot of a phone. */
export function Shell({ at, path, theme, onTheme, onGo, children }: { at: string; path: string[]; theme: Theme; onTheme: (next: Theme) => void; onGo: (view: View) => void; children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Menu at={at} onGo={onGo} />
      <div className="flex min-w-0 flex-1 flex-col px-(--vet-main-pad-x) pb-8 pt-(--vet-frame-gap) mobile:px-0 mobile:pb-20">
        <Top path={path} theme={theme} onTheme={onTheme} />
        <main id="main" className="min-w-0 flex-1 pt-5 mobile:px-4 mobile:pt-4">
          {children}
        </main>
      </div>
      <Foot at={at} onGo={onGo} />
    </div>
  )
}
