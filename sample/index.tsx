import { Home as HomeIcon, ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { setupLook, setupPlainGlass, Tray, useTableFrame } from '../src'
import { Elements } from './elements'
import { Shell, type Theme, type View } from './frame'
import { Home } from './home'
import { Orders } from './orders'

const page = document.documentElement
const asked = new URLSearchParams(window.location.search || window.location.hash.slice(1))
type Nav = 'light' | 'blue' | 'navy'
const VIEWS: [View, string][] = [['elements', 'Bộ element'], ['orders', 'Đơn hàng'], ['home', 'Trang chủ']]

page.dataset.theme = asked.get('theme') ?? 'light'
page.dataset.nav = asked.get('nav') ?? 'light'
setupPlainGlass()
setupLook({ markOf: (name) => ({ 'Đơn hàng': { series: 2, icon: ShoppingCart }, 'Trang chủ': { series: 1, icon: HomeIcon } })[name] })

function Sample() {
  const [view, setView] = useState<View>((asked.get('view') as View | null) ?? 'elements')
  const [nav, setNav] = useState(page.dataset.nav as Nav)
  const [theme, setTheme] = useState(page.dataset.theme as Theme)
  useTableFrame()
  const look = (next: Theme) => {
    page.dataset.theme = next
    setTheme(next)
  }
  const go = (next: View) => {
    setView(next)
    window.scrollTo(0, 0)
  }
  return (
    <>
      {asked.has('bare') ? null : (
        <div className="flex flex-wrap items-center gap-3 px-6 pt-3 mobile:px-4">
          <Tray label="Màn" options={VIEWS.map(([key, label]) => ({ key, label }))} value={view} onChange={go} />
          <Tray label="Nền" options={[{ key: 'light', label: 'Sáng' }, { key: 'dark', label: 'Tối' }]} value={theme} onChange={look} />
          {view === 'elements' ? null : (
            <span className="mobile:hidden">
              <Tray
                label="Thanh bên"
                options={[{ key: 'light', label: 'Thanh bên sáng' }, { key: 'blue', label: 'Xanh dịu' }, { key: 'navy', label: 'Navy nhẹ' }]}
                value={nav}
                onChange={(next) => {
                  page.dataset.nav = next
                  setNav(next)
                }}
              />
            </span>
          )}
        </div>
      )}
      {view === 'elements' ? (
        <Elements theme={theme} onTheme={look} />
      ) : (
        <Shell at={view === 'home' ? 'Trang chủ' : 'Đơn hàng'} path={view === 'home' ? ['Trang chủ'] : ['Bán hàng', 'Đơn hàng']} theme={theme} onTheme={look} onGo={go}>
          {view === 'home' ? <Home /> : <Orders />}
        </Shell>
      )}
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <MemoryRouter>
    <Sample />
  </MemoryRouter>,
)
