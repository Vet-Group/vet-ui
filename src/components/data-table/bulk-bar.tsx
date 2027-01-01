import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { Button } from '../ui/button'
import { formatNumber } from '../../lib/format'
import { MOBILE_QUERY, useMediaQuery } from '../../lib/media-query'

/**
 * Bar above a table once rows are chosen. Rows are chosen by `name`, across pages. "Chọn cả N dòng khớp bộ lọc"
 * switches the screen to sending the filter instead of the names (UX-05): `allMatching` is the screen's flag, and
 * the screen shows its own preview "áp dụng cho N dòng trong M đơn" before anything runs. The bar is navy and floats at
 * the foot of the screen (V5, khuôn Danh sách), so choosing a row never moves the table. On a phone it floats above the bottom tabs while the cards scroll: the count and "Bỏ chọn" on its first line, then the actions across
 * its width, two quiet buttons marked `data-bar="pair"` side by side, each a thumb high; the screen leaves room under
 * its last card (`BULK_BAR_ROOM`) so the bar never hides it.
 */
/** The room a screen leaves under its list while the bar floats over the foot of the screen. */
export const BULK_BAR_ROOM = 'h-16 mobile:h-40'

/** A quiet button on the navy of the bar. */
const QUIET = 'text-on-ink hover:bg-ink-hover hover:text-on-ink'

export function BulkBar({
  selected,
  total,
  allMatching,
  onSelectAllMatching,
  onClear,
  children,
}: {
  selected: number
  /** Rows matching the filters, from the server. */
  total: number
  allMatching: boolean
  onSelectAllMatching: () => void
  onClear: () => void
  /** The actions of this screen. */
  children?: ReactNode
}) {
  const phone = useMediaQuery(MOBILE_QUERY)
  if (selected === 0 && !allMatching) return null
  const clear = (
    <Button variant="ghost" size="sm" className={QUIET} onClick={onClear}>
      Bỏ chọn
    </Button>
  )
  return (
    <div
      role="region"
      aria-label="Thao tác hàng loạt"
      className="fixed bottom-5 left-1/2 z-20 flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center gap-3 rounded-card bg-ink px-4 py-2.5 text-sm text-on-ink shadow-dropdown [&_.text-muted]:text-on-ink [&_.text-secondary]:text-on-ink mobile:inset-x-3 mobile:w-auto mobile:max-w-none mobile:translate-x-0 mobile:bottom-[calc(var(--vet-tabbar-h)+env(safe-area-inset-bottom)+8px)] mobile:gap-2"
    >
      <span aria-live="polite" className="font-medium mobile:flex-1">
        {allMatching
          ? `Đã chọn cả ${formatNumber(total)} dòng khớp bộ lọc`
          : `Đã chọn ${formatNumber(selected)} dòng`}
      </span>
      {/* On a phone "Bỏ chọn" closes the head of the bar, so the buttons under it are the actions alone. */}
      {phone ? clear : null}
      {!allMatching && total > selected ? (
        <Button variant="ghost" size="sm" className={cn(QUIET, 'mobile:order-1 mobile:w-full')} onClick={onSelectAllMatching}>
          {`Chọn cả ${formatNumber(total)} dòng khớp bộ lọc`}
        </Button>
      ) : null}
      {/* On a phone: two columns, each thing across both but a button marked `data-bar="pair"`, a thumb high. */}
      <div className="ml-auto flex flex-wrap items-center gap-2 mobile:order-2 mobile:ml-0 mobile:grid mobile:w-full mobile:grid-cols-2 mobile:[&>*]:col-span-2 mobile:[&>[data-bar=pair]]:col-span-1 mobile:[&_button]:min-h-11">
        {children}
        {phone ? null : clear}
      </div>
    </div>
  )
}
