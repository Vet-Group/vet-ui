import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type Cell,
  type ColumnDef,
  type Row,
  type RowSelectionState,
  type SortingState,
  type Updater,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { memo, startTransition, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { useHref } from 'react-router-dom'
import { Button } from '../ui/button'
import { Checkbox } from '../ui/checkbox'
import { Select } from '../ui/field'
import { NoMatch } from '../empty-state'
import { Skeleton } from '../ui/skeleton'
import { isGlass } from '../../lib/colours'
import { cn } from '../../lib/cn'
import type { Density } from '../../lib/density'
import { formatNumber } from '../../lib/format'
import { MOBILE_QUERY, useMediaQuery } from '../../lib/media-query'
import { onPlainClick } from '../../lib/plain-click'

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    /** The column draws the button that opens the row itself (with `table.options.meta`), so the table does not wrap its cell. */
    selfOpens?: boolean
    /** The column stays at the start of the table while the table scrolls sideways, e.g. the code a row is about. */
    sticky?: boolean
    /** The column sits closer to its neighbours (8px each side, not 16px), for a wide table of short numbers. */
    tight?: boolean
    /** The column takes the width the others leave and cuts what does not fit, so the table never scrolls sideways
     * for it, e.g. the title of a feedback; its cell truncates its own text. */
    grow?: boolean
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface TableMeta<TData> {
    openRow?: string | null
    onOpenRow?: (id: string) => void
  }
}

/** The look of the button that opens a row, for the table's first cell and for a column that draws it itself. */
export const OPEN_ROW_CLASS = 'text-left text-sm font-medium text-info no-underline hover:text-info hover:underline'

export interface DataTableProps<T> {
  /** Name of the table for assistive technology, e.g. "Đơn hàng". */
  label: string
  /** Column ids are the field names the server sorts by; a column it cannot sort by says `enableSorting: false`. */
  columns: ColumnDef<T>[]
  /** The current page, as the server returned it. Paging, sorting and filtering are the server's. */
  rows: T[]
  /** Rows matching the filters across all pages. */
  total: number
  page: number
  pageSize: number
  onPageChange: (page: number) => void
  /** `name` of a row: selection and the open record are kept by it, so they survive a change of page. */
  getRowId: (row: T) => string
  density: Density
  loading?: boolean
  /** "field asc" or "field desc"; empty for the server's default order. */
  sort?: string
  onSortChange?: (sort: string) => void
  /** Rows chosen, by name, across pages. Omit both to show no checkboxes. */
  selected?: ReadonlySet<string>
  onSelectedChange?: (next: Set<string>) => void
  /** Rows that may be chosen; others show a disabled checkbox and stay out of "choose the page". All by default. */
  canSelect?: (row: T) => boolean
  /**
   * Rows that may not be chosen show no checkbox at all (an empty space the size of one stays, so the columns keep
   * their place), and the "choose the page" box shows only while the page has a row that may be chosen.
   */
  hideUnselectable?: boolean
  openRow?: string | null
  onOpenRow?: (name: string) => void
  /**
   * The route of a row's record, as a `Link` takes it: Ctrl, Cmd or Shift with the click on the row, or its middle
   * button, opens it in a new tab.
   */
  rowHref?: (name: string) => string
  /** The whole row opens its record (click, or Enter on the focused row); its checkbox, links and buttons keep their own. */
  openOnRowClick?: boolean
  /** Classes of a row's `<tr>` drawn from its data, after the table's own, e.g. a mark at its start. */
  rowClassName?: (row: T) => string | undefined
  /** On a phone rows are cards (UX-08), drawn by the screen; without it each row is a card of its cells (`table-frame.ts`). */
  renderCard?: (row: T) => ReactNode
  /** On a phone, a card of a table that chooses rows starts with its checkbox; without it the cards choose nothing. */
  selectCards?: boolean
  /**
   * Phone cards load more instead of paging (survey 2.9): the screen appends the next page to `rows` and this shows
   * "Tải thêm N" while `rows` holds fewer than `total`. Without it the phone gets the same pager as the desktop.
   */
  onLoadMore?: () => void
  /** Shown when no row matches the filters. */
  empty?: ReactNode
  /** Takes every filter off: the empty table then offers "Xoá lọc" (TN-08). */
  onClearFilters?: () => void
  /** Lets the person choose 10, 25, 50 or 100 rows a page (GD-06.2). */
  onPageSizeChange?: (size: number) => void
  /** Beside the pager, e.g. the density toggle of a screen. */
  footerEnd?: ReactNode
  /** A CSS height: the table scrolls inside it, under a header that stays. A new page starts from its first row. */
  maxHeight?: string
  /** The pager at the end says the same as a `TablePager` in the bar of the screen. */
  briefPager?: boolean
  /** What the pager counts, e.g. "đơn": "1–50 trong 128 đơn". */
  totalNoun?: string
  /** False for a table that always holds all its rows on one page: no pager at its end. */
  pager?: boolean
  /**
   * Draws a row again only when its own data, its tick or its opening changed, for a long table that is read again often. Only
   * for a table whose cells read nothing but their row: a name of a store that arrives later, or the time, stays as first
   * drawn until the row changes or `columns` is a new list. `columns` must then be the same list from draw to draw.
   */
  steadyRows?: boolean
}

/** "1–50 trong 1.234" (GD-06.2), with what is counted when the screen says it. */
export const pageRangeText = (page: number, pageSize: number, total: number, noun?: string): string => {
  const last = Math.min(page * pageSize, total)
  // A page past the last one, e.g. an old link after rows left the list: no row is on screen.
  if (total > 0 && (page - 1) * pageSize >= total) return `Trang ${formatNumber(page)} không có dòng, tổng ${formatNumber(total)}${noun ? ` ${noun}` : ''}`
  const range = total === 0 ? '0' : `${formatNumber((page - 1) * pageSize + 1)}–${formatNumber(last)}`
  return `${range} trong ${formatNumber(total)}${noun ? ` ${noun}` : ''}`
}

/**
 * The rows a page may hold, and what a list starts with (GD-06.2): the server's own numbers (`LIST_PAGE_SIZE`,
 * `MAX_PAGE_SIZE`), which refuses more. Đơn hàng and Tồn kho offer 50, 100 and 200 with a picker of their own.
 */
export const PAGE_SIZES = [10, 25, 50, 100] as const
export const DEFAULT_PAGE_SIZE = 25

function PageButtons({
  page,
  pages,
  loading,
  onPageChange,
  iconOnly = false,
}: {
  page: number
  pages: number
  loading: boolean
  onPageChange: (page: number) => void
  iconOnly?: boolean
}) {
  const words = iconOnly ? 'sr-only' : undefined
  const size = iconOnly ? 'icon' : 'sm'
  return (
    <>
      <Button variant="secondary" size={size} disabled={page <= 1 || loading} onClick={() => onPageChange(page - 1)}>
        <ChevronLeft className="size-4" aria-hidden />
        <span className={words}>Trước</span>
      </Button>
      <Button variant="secondary" size={size} disabled={page >= pages || loading} onClick={() => onPageChange(page + 1)}>
        <span className={words}>Sau</span>
        <ChevronRight className="size-4" aria-hidden />
      </Button>
    </>
  )
}

/** The pager for the bar of a screen, so a person need not reach the end of the table to turn the page. */
export function TablePager({
  label,
  page,
  total,
  pageSize,
  onPageChange,
  loading = false,
  compact = false,
}: Pick<DataTableProps<unknown>, 'label' | 'page' | 'total' | 'pageSize' | 'onPageChange' | 'loading'> & {
  /** For a narrow bar: fewer words, buttons with only their arrow and big enough for a thumb. */
  compact?: boolean
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  return (
    <nav aria-label={`Lật trang ${label}`} className="flex items-center gap-2 text-sm text-secondary">
      <span>{pageRangeText(page, pageSize, total)}</span>
      <PageButtons page={page} pages={pages} loading={loading} onPageChange={onPageChange} iconOnly={compact} />
    </nav>
  )
}

/** A row as a card on a phone: the whole card opens the record. */
const cardClass = (open: boolean): string =>
  cn(
    'block min-h-11 w-full bg-transparent px-3.5 py-3 text-left text-heading no-underline hover:bg-selected hover:text-heading hover:no-underline',
    open && 'bg-chosen shadow-[inset_3px_0_0_var(--vet-accent)]',
  )

/** A click on a control inside a row (its checkbox, a link, a button) is that control's, not the row's. */
const ROW_STEP: Record<string, 'nextElementSibling' | 'previousElementSibling'> = {
  j: 'nextElementSibling',
  ArrowDown: 'nextElementSibling',
  k: 'previousElementSibling',
  ArrowUp: 'previousElementSibling',
}

const inControl = (node: EventTarget | null): boolean =>
  node instanceof Element && node.closest('button, a, input, label, select, textarea, [role="checkbox"], [data-control]') !== null

export const parseSort = (sort: string | undefined): SortingState => {
  const [id, direction] = (sort ?? '').trim().split(/\s+/)
  return id ? [{ id, desc: direction?.toLowerCase() === 'desc' }] : []
}

/** Click order of a column: ascending, descending, back to the server's default. */
export function nextSort(current: string | undefined, id: string): string {
  const [active] = parseSort(current)
  if (!active || active.id !== id) return `${id} asc`
  return active.desc ? '' : `${id} desc`
}

// The start of a column that stays put: its cell has a background so the columns scrolling under it do not show through.
const stays = 'sticky left-0 z-[2] shadow-[inset_-1px_0_0_var(--color-divider)]'

/** The list as it was first given, while a new one holds the very same things: a screen may make its list anew each time. */
function useSameList<I>(list: I[]): I[] {
  const [kept, setKept] = useState(list)
  if (kept === list || (kept.length === list.length && kept.every((item, at) => item === list[at]))) return kept
  setKept(list)
  return list
}

/**
 * The rows with each one that says the same as before kept as it was: a list read again is made of new objects, though most
 * of them changed nothing.
 */
function useSteadyRows<T>(rows: T[], getRowId: (row: T) => string, on: boolean): T[] {
  const [seen, setSeen] = useState({ given: rows, kept: rows })
  if (!on || seen.given === rows) return on ? seen.kept : rows
  const before = new Map(seen.kept.map((row) => [getRowId(row), row]))
  const kept = rows.map((row) => {
    const old = before.get(getRowId(row))
    return old !== undefined && JSON.stringify(old) === JSON.stringify(row) ? old : row
  })
  setSeen({ given: rows, kept })
  return kept
}

/** The rows a new list shows at once: more than a screen holds. */
const FIRST_ROWS = 30
/** A list up to this long is drawn whole: two steps would only bring its last rows later. */
const SHORT_LIST = 60
/** The rest of a list up to this long is drawn in one go, which has it on the page soonest; more would hold up the keys. */
const LONG_LIST = 300

/**
 * How many of `ids` to draw now. A list that has none of the rows of the one before it (the first of a screen, another page)
 * starts with `FIRST_ROWS`, so it is seen at once, and the rest follows as soon as these are on the screen. A
 * list that keeps rows, as one read again does, is drawn whole.
 */
function useFirstRows(ids: string[]): number {
  const [list, setList] = useState({ ids, whole: ids.length <= SHORT_LIST })
  let whole = list.whole
  if (list.ids !== ids) {
    const before = new Set(list.ids)
    whole = ids.length <= SHORT_LIST || ids.some((id) => before.has(id))
    setList({ ids, whole })
  }
  useEffect(() => {
    if (whole) return
    const drawRest = () => setList({ ids, whole: true })
    if (ids.length > LONG_LIST) return startTransition(drawRest)
    let timer: number | undefined
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(drawRest)
    })
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [whole, ids])
  return whole ? ids.length : FIRST_ROWS
}

/** More than a row takes, for the moment before the rows are measured. */
const TALL_ROW = 120

/**
 * Stands after the first rows and takes the height the others will need, so the page keeps its length and its place. It starts
 * too tall: measuring lays the page out, and Firefox scrolls a page that is too short at that moment for good.
 */
function RoomForRows({ count }: { count: number }) {
  const room = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const list = room.current?.previousElementSibling
    if (!room.current || !list) return
    const rows = list instanceof HTMLTableElement ? list.tBodies[0] : list
    room.current.style.height = `${((rows?.getBoundingClientRect().height ?? 0) / FIRST_ROWS) * count}px`
  }, [count])
  return <div ref={room} aria-hidden style={{ height: count * TALL_ROW }} />
}

/** What a row asks of its table. Read when it is used, so the table may draw again without its rows. */
interface RowDoes {
  open: (name: string) => void
  pick: (name: string, value: boolean, shift: boolean) => void
  newTab: (name: string) => void
}

interface TableRowProps<T> {
  row: Row<T>
  /** The same list until the data or the columns change. */
  cells: Cell<T, unknown>[]
  /** Not read: another number draws the row again. */
  pass: number
  does: RefObject<RowDoes>
  ticked: boolean
  tickable: boolean
  open: boolean
  selectable: boolean
  hideUnselectable: boolean
  opens: boolean
  rowOpens: boolean
  linked: boolean
  rowPadding: string
  className?: string
}

/** A part of its own, so that a tick on one of 100 rows leaves 99 alone. */
function PlainRow<T>({ row, cells, does, ticked, tickable, open, selectable, hideUnselectable, opens, rowOpens, linked, rowPadding, className }: TableRowProps<T>) {
  // The compiler would keep the cells of a row that is drawn again for another `pass`.
  'use no memo'
  const shiftHeld = useRef(false)
  return (
    <tr
      aria-selected={ticked || undefined}
      data-open={open ? 'true' : undefined}
      tabIndex={rowOpens ? 0 : undefined}
      onClick={
        rowOpens
          ? (event) => {
              if (inControl(event.target)) return
              if (linked && (event.ctrlKey || event.metaKey || event.shiftKey)) does.current.newTab(row.id)
              else does.current.open(row.id)
            }
          : undefined
      }
      onAuxClick={
        rowOpens && linked
          ? (event) => {
              if (event.button !== 1 || inControl(event.target)) return
              event.preventDefault()
              does.current.newTab(row.id)
            }
          : undefined
      }
      onKeyDown={
        rowOpens
          ? (event) => {
              if (event.target !== event.currentTarget) return
              if (event.key === 'Enter') return does.current.open(row.id)
              // j/k or the arrows move to the next or previous row; Enter opens it.
              const step = event.ctrlKey || event.metaKey || event.altKey ? undefined : ROW_STEP[event.key]
              const next = step ? event.currentTarget[step] : null
              if (next instanceof HTMLElement) {
                event.preventDefault()
                next.focus()
              }
            }
          : undefined
      }
      className={cn(
        'group/row border-b border-divider last:border-b-0',
        // The order just seen: the row's tone with the accent bar at its start, as is the row the keyboard is on.
        open ? 'bg-chosen [&>td:first-child]:shadow-[inset_3px_0_0_var(--vet-accent)]' : 'hover:bg-selected',
        rowOpens &&
          'cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring focus-visible:bg-selected focus-visible:[&>td:first-child]:shadow-[inset_3px_0_0_var(--vet-accent)]',
        // A ticked row is pink, so the choice is still seen when the table is scrolled sideways.
        ticked && 'bg-accent-soft hover:bg-accent-soft',
        className,
      )}
    >
      {selectable ? (
        // The whole cell is the checkbox's: a click beside the box chooses the row, it does not open it.
        <td
          data-control=""
          className={cn('px-4', rowPadding, rowOpens && 'cursor-default')}
          // Shift with a click would also mark the text between the two rows.
          onMouseDown={(event) => {
            if (event.shiftKey) event.preventDefault()
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget && tickable) does.current.pick(row.id, !ticked, event.shiftKey)
          }}
        >
          {hideUnselectable && !tickable ? (
            <span aria-hidden className="block size-5" />
          ) : (
            <Checkbox
              aria-label={`Chọn ${row.id}`}
              disabled={!tickable}
              checked={ticked}
              onClick={(event) => {
                shiftHeld.current = event.shiftKey
              }}
              onCheckedChange={(value) => does.current.pick(row.id, value === true, shiftHeld.current)}
            />
          )}
        </td>
      ) : null}
      {cells.map((cell, index) => (
        <td
          key={cell.id}
          className={cn(
            cell.column.columnDef.meta?.tight ? 'px-2' : 'px-4',
            rowPadding,
            // A cell of no width of its own in a table as wide as its box takes what is left, and no more.
            cell.column.columnDef.meta?.grow && 'w-full max-w-0',
            cell.column.columnDef.meta?.sticky &&
              cn(stays, 'bg-surface group-hover/row:bg-selected group-focus-visible/row:bg-selected group-data-[open=true]/row:bg-chosen'),
          )}
        >
          {index === 0 && opens && !cell.column.columnDef.meta?.selfOpens ? (
            <button
              type="button"
              aria-current={open ? 'true' : undefined}
              onClick={() => does.current.open(row.id)}
              className={OPEN_ROW_CLASS}
            >
              {flexRender(cell.column.columnDef.cell, cell.getContext())}
            </button>
          ) : (
            flexRender(cell.column.columnDef.cell, cell.getContext())
          )}
        </td>
      ))}
    </tr>
  )
}
const TableRow = memo(PlainRow) as typeof PlainRow

/** For `steadyRows`: TanStack makes every row anew when one of them changes, so a row is known by its data. */
const SteadyRow = memo(PlainRow, (before, after) => {
  const same = (Object.keys(after) as (keyof typeof after)[]).every((key) => key === 'row' || key === 'cells' || before[key] === after[key])
  return (
    same &&
    before.row.original === after.row.original &&
    before.row.index === after.row.index &&
    before.cells.length === after.cells.length &&
    before.cells.every((cell, at) => cell.column.columnDef === after.cells[at]?.column.columnDef)
  )
}) as typeof PlainRow

/**
 * Server-paged table (FE-07, UX-12). It renders what it is given and never sorts, filters or slices:
 * TanStack Table runs in manual mode, so `total` is the server's count under permission and store scope.
 */
export function DataTable<T>(props: DataTableProps<T>) {
  const {
    label,
    columns,
    rows,
    total,
    page,
    pageSize,
    onPageChange,
    getRowId,
    density,
    loading = false,
    sort,
    onSortChange,
    selected,
    onSelectedChange,
    canSelect,
    hideUnselectable = false,
    openRow,
    onOpenRow,
    rowHref,
    openOnRowClick = false,
    rowClassName,
    renderCard,
    selectCards = false,
    onLoadMore,
    empty,
    onClearFilters,
    onPageSizeChange,
    footerEnd,
    maxHeight,
    briefPager = false,
    totalNoun,
    pager = true,
    steadyRows = false,
  } = props
  const phone = useMediaQuery(MOBILE_QUERY)
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0
  }, [page])
  // A new tab and an anchor leave the router, so they take the address with its basename (`/workspace`).
  const root = useHref('/').replace(/\/$/, '')
  const selectable = Boolean(selected && onSelectedChange)
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const rowSelection = useMemo<RowSelectionState>(
    () => Object.fromEntries([...(selected ?? [])].map((name) => [name, true])),
    [selected],
  )

  const data = useSameList(useSteadyRows(rows, getRowId, steadyRows))
  const shownColumns = useSameList(columns)

  // TanStack Table hands back one stable table object; the React Compiler skips memoizing this component, which is expected.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns: shownColumns,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    pageCount: pages,
    meta: { openRow, onOpenRow },
    enableRowSelection: selectable && canSelect ? (row) => canSelect(row.original) : selectable,
    enableSortingRemoval: true,
    state: { rowSelection, sorting: parseSort(sort), pagination: { pageIndex: page - 1, pageSize } },
    onRowSelectionChange: (updater: Updater<RowSelectionState>) => {
      if (!onSelectedChange) return
      const next = typeof updater === 'function' ? updater(rowSelection) : updater
      onSelectedChange(new Set(Object.keys(next).filter((name) => next[name])))
    },
  })

  // GD-03.5: 56, 48 or 40px at least (the height of a cell is its least).
  const rowPadding = density === 'compact' ? 'h-10 py-1' : density === 'roomy' ? 'h-14 py-2' : 'h-row py-2'
  // A collapsed border does not travel with a sticky cell, so the line under the header is drawn on the cell.
  const headStays = maxHeight ? 'sticky top-0 z-[1] bg-selected shadow-[inset_0_-1px_0_var(--color-line)]' : ''
  const rowOpens = openOnRowClick && Boolean(onOpenRow)
  const headerGroups = table.getHeaderGroups()
  // Under a heading over several columns (`columns` of a ColumnDef), a column outside any group spans every header row
  // from its first, rather than leaving an empty cell above its heading.
  const headed = new Set<string>()
  const shown = table.getRowModel().rows
  // While the table shows that it is loading it has no rows on screen, so what comes next is a new list.
  const drawn = shown.slice(0, useFirstRows(useMemo(() => (loading ? [] : shown.map((row) => row.id)), [loading, shown])))
  const later = drawn.length < shown.length ? <RoomForRows count={shown.length - drawn.length} /> : null
  // The row last ticked or unticked on this page. With Shift held, the next tick gives every row from that one to the
  // clicked one the same tick, so a run of rows is chosen from its first and its last.
  const anchor = useRef<string | null>(null)
  const pick = (name: string, value: boolean, shift: boolean) => {
    const from = shift && anchor.current !== null ? shown.findIndex((row) => row.id === anchor.current) : -1
    const to = shown.findIndex((row) => row.id === name)
    anchor.current = name
    if (!onSelectedChange || to < 0) return
    const next = new Set(selected)
    const run = shown.slice(from < 0 ? to : Math.min(from, to), Math.max(from, to) + 1)
    for (const row of run) {
      if (!row.getCanSelect()) continue
      if (value) next.add(row.id)
      else next.delete(row.id)
    }
    onSelectedChange(next)
  }
  const newTab = (name: string) => window.open(`${root}${rowHref?.(name)}`, '_blank', 'noopener')
  const does = useRef<RowDoes>({ open: () => {}, pick, newTab })
  useLayoutEffect(() => {
    does.current = { open: (name) => onOpenRow?.(name), pick, newTab }
  })
  // A cell may read what the table cannot see (the names of stores, the time), so every draw of the table draws every row,
  // but for the one that comes with a tick or a row opened, and the table's own second step (nothing given to it changed):
  // those leave the other rows alone.
  const before = useRef({ props, pass: 0 })
  // A draw that React throws away only costs one more draw of the rows.
  const last = before.current.props
  const pass = steadyRows ? 0 : before.current.pass + (last !== props && last.selected === selected && last.openRow === openRow ? 1 : 0)
  before.current = { props, pass }
  const RowPart = steadyRows ? SteadyRow : TableRow
  const loadMore = phone && renderCard && onLoadMore
  const cardTicks = selectable && selectCards
  const footer = loadMore ? (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm text-secondary">
      <span aria-live="polite">{pageRangeText(1, rows.length, total, totalNoun)}</span>
      {rows.length < total ? (
        <Button variant="secondary" size="lg" disabled={loading} onClick={onLoadMore}>
          {`Tải thêm ${formatNumber(pageSize)}`}
        </Button>
      ) : null}
    </div>
  ) : (
    <nav aria-label={`Phân trang ${label}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm text-secondary">
      <span aria-live="polite">
        {pageRangeText(page, pageSize, total, totalNoun)}
        {briefPager || onPageSizeChange ? null : ` · ${formatNumber(pageSize)} dòng mỗi trang`}
      </span>
      <span className="flex flex-wrap items-center gap-2">
        {footerEnd}
        {onPageSizeChange ? (
          <label className="flex items-center gap-2 whitespace-nowrap">
            <Select aria-label={`Số dòng mỗi trang của ${label}`} className="w-auto" value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))}>
              {[...new Set([...PAGE_SIZES, pageSize])].sort((a, b) => a - b).map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </Select>
            dòng mỗi trang
          </label>
        ) : null}
        <PageButtons page={page} pages={pages} loading={loading} onPageChange={onPageChange} />
      </span>
    </nav>
  )

  const body = loading ? (
    <div role="status" aria-label="Đang tải" aria-busy="true" className="animate-appear-late grid gap-2 p-4">
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton key={index} className="h-8 w-full" />
      ))}
    </div>
  ) : shown.length === 0 ? (
    empty ? (
      <div className={cn('flex flex-col items-center gap-3 px-4 py-10 text-center text-sm', !isGlass() && 'text-secondary')}>
        <div>{empty}</div>
        {onClearFilters ? <Button onClick={onClearFilters}>Xoá lọc</Button> : null}
      </div>
    ) : <NoMatch onClear={onClearFilters} />
  ) : phone && renderCard ? (
    <>
    <ul className="m-0 list-none divide-y divide-divider p-0">
      {drawn.map((row) => (
        <li key={row.id} className={cardTicks ? 'flex items-stretch' : undefined}>
          {cardTicks ? (
            // The strip at the start of the card is the checkbox's, the size of a thumb: a tap there chooses, it does not open.
            <label data-control="" className="flex w-12 shrink-0 cursor-pointer items-start justify-center pt-3.5">
              {hideUnselectable && !row.getCanSelect() ? (
                    <span aria-hidden className="block size-5" />
                  ) : (
                <Checkbox aria-label={`Chọn ${row.id}`} disabled={!row.getCanSelect()} checked={row.getIsSelected()} onCheckedChange={(value) => pick(row.id, value === true, false)} />
              )}
            </label>
          ) : null}
          {rowHref ? (
            <a
              href={`${root}${rowHref(row.id)}`}
              aria-current={openRow === row.id ? 'true' : undefined}
              onClick={onPlainClick(() => onOpenRow?.(row.id))}
              className={cn(cardClass(openRow === row.id), cardTicks && 'min-w-0 flex-1 pl-0')}
            >
              {renderCard(row.original)}
            </a>
          ) : (
            <button
              type="button"
              aria-current={openRow === row.id ? 'true' : undefined}
              onClick={() => onOpenRow?.(row.id)}
              className={cn(cardClass(openRow === row.id), cardTicks && 'min-w-0 flex-1 pl-0')}
            >
              {renderCard(row.original)}
            </button>
          )}
        </li>
      ))}
    </ul>
    {later}
    </>
  ) : (
    <div ref={scroller} className={maxHeight ? 'overflow-auto' : 'overflow-x-auto'} style={maxHeight ? { maxHeight } : undefined}>
      <table aria-label={label} className="w-full border-collapse text-left" style={{ fontSize: 'var(--vet-text-table)' }}>
        <thead>
          {headerGroups.map((group, level) => (
            <tr key={group.id} className="border-b border-line bg-selected">
              {selectable && level === 0 ? (
                <th scope="col" rowSpan={headerGroups.length} className={cn('h-table-header w-13 px-4 py-0', headStays)}>
                  {hideUnselectable && !shown.some((row) => row.getCanSelect()) ? (
                    <span aria-hidden className="block size-5" />
                  ) : (
                    <Checkbox
                      aria-label="Chọn các dòng của trang này"
                      checked={
                        table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false
                      }
                      onCheckedChange={(value) => table.toggleAllPageRowsSelected(value === true)}
                    />
                  )}
                </th>
              ) : null}
              {group.headers.map((header) => {
                if (headed.has(header.column.id)) return null
                const leaf = header.column.columns.length === 0
                if (leaf) headed.add(header.column.id)
                const rowSpan = leaf && header.isPlaceholder ? headerGroups.length - level : undefined
                const sorted = header.column.getIsSorted()
                // Not `getCanSort()`: it also asks for an accessor, and the server sorts a column that only draws its cell.
                const sortable = header.column.columnDef.enableSorting !== false && Boolean(onSortChange)
                return (
                  <th
                    key={header.id}
                    scope={leaf ? 'col' : 'colgroup'}
                    colSpan={header.colSpan > 1 ? header.colSpan : undefined}
                    rowSpan={rowSpan}
                    aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}
                    className={cn(
                      'h-table-header whitespace-nowrap py-0 text-label font-semibold text-heading',
                      header.column.columnDef.meta?.tight ? 'px-2' : 'px-4',
                      header.column.columnDef.meta?.grow && 'w-full',
                      // A group's heading sits centred over its columns, with a line under it.
                      !leaf && 'border-b border-line text-center',
                      rowSpan && 'align-bottom',
                      headStays,
                      header.column.columnDef.meta?.sticky && cn(stays, 'bg-selected'),
                    )}
                  >
                    {header.isPlaceholder && !leaf ? null : sortable ? (
                      <button
                        type="button"
                        onClick={() => onSortChange?.(nextSort(sort, header.column.id))}
                        className="inline-flex items-center gap-1 font-semibold hover:underline"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {sorted === 'asc' ? (
                          <ArrowUp className="size-3.5" aria-hidden />
                        ) : sorted === 'desc' ? (
                          <ArrowDown className="size-3.5" aria-hidden />
                        ) : (
                          <ArrowUpDown className="size-3.5 opacity-60" aria-hidden />
                        )}
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </th>
                )
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {drawn.map((row) => (
            <RowPart
              key={row.id}
              row={row}
              cells={row.getVisibleCells()}
              does={does}
              pass={pass}
              ticked={row.getIsSelected()}
              tickable={row.getCanSelect()}
              open={openRow === row.id}
              selectable={selectable}
              hideUnselectable={hideUnselectable}
              opens={Boolean(onOpenRow)}
              rowOpens={rowOpens}
              linked={Boolean(rowHref)}
              rowPadding={rowPadding}
              className={rowClassName?.(row.original)}
            />
          ))}
        </tbody>
      </table>
      {later}
    </div>
  )

  return (
    <section className="min-w-0 overflow-hidden rounded-card border border-line bg-surface" aria-label={`Bảng ${label}`}>
      {body}
      {pager ? <div className="border-t border-divider">{footer}</div> : null}
    </section>
  )
}
