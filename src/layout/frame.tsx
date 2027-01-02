import type { ComponentProps, ReactNode } from 'react'
import { cn } from '../lib/cn'

/*
 * The frame of the Workspace: the menu, the bar over the page and the bar at the foot of a phone. What is in them is the
 * shell's; how they look is here and in styles/elements.css alone.
 */

/** The menu at the side (`.vet-nav`): a head, the entries, a foot. Folded, it is as wide as an icon. */
export function SideMenu({ label, folded = false, head, foot, className, children }: { label: string; folded?: boolean; head?: ReactNode; foot?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <aside aria-label={label} className={cn('vet-nav sticky top-0 flex h-screen shrink-0 flex-col overflow-hidden mobile:hidden', folded ? 'w-sidebar-collapsed' : 'w-sidebar', className)}>
      {head}
      <nav aria-label={label} className="flex min-h-0 flex-1">
        {children}
      </nav>
      {foot}
    </aside>
  )
}

/** One entry of the menu; the element says which one is in view: `aria-current="page"`. */
export const menuEntryClass = (folded = false): string =>
  cn('flex min-h-(--vet-nav-item-h) min-w-0 items-center gap-2.5 rounded-control text-sm text-fg hover:bg-selected hover:no-underline', folded ? 'justify-center' : 'px-3')

/**
 * The bar over the page (`.vet-bar`). On a desk it leaves with the page; on a phone it stays at the top (`sticky top-0 z-20` of
 * the shell), and only there the page is seen through it.
 */
export function TopBar({ className, ...props }: ComponentProps<'header'>) {
  return <header className={cn('vet-bar flex h-topbar flex-none items-center gap-3 px-5 mobile:h-(--vet-header-h-mobile) mobile:px-3', className)} {...props} />
}

/** The bar at the foot of a phone (`.vet-foot`): up to five places, an icon over its word. */
export function BottomBar({ className, ...props }: ComponentProps<'nav'>) {
  return <nav className={cn('vet-foot fixed inset-x-0 bottom-0 z-30 hidden pb-[env(safe-area-inset-bottom)] mobile:flex', className)} {...props} />
}

export const bottomEntryClass = 'flex min-h-(--vet-tabbar-h) min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs hover:no-underline'

/** How many wait behind an entry (`.vet-count`), read out with what they are. */
export function Count({ value, of, className }: { value: number; of: string; className?: string }) {
  if (value <= 0) return null
  return (
    <span className={cn('vet-count shrink-0', className)}>
      {value > 99 ? '99+' : value}
      <span className="sr-only"> {of}</span>
    </span>
  )
}
