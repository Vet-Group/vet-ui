import type { ColumnDef } from '@tanstack/react-table'
import { Download, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge, BulkBar, Button, DataTable, FilterTags, Input, PageHeader, Select, Tabs, Tray, type Tone } from '../src'
import { Face } from './frame'

export interface Order {
  code: string
  shop: string
  buyer: string
  state: string
  tone: Tone
  due: string
  late: boolean
  by: string
  total: string
}

const STATES: [string, Tone][] = [
  ['Mới', 'info'],
  ['Đang sản xuất', 'review'],
  ['Chờ khách trả lời', 'warn'],
  ['Đã giao', 'success'],
  ['Trễ hạn', 'critical'],
  ['Tạm dừng', 'neutral'],
]
const SHOPS = ['Cửa hàng Lá Xanh', 'Cửa hàng Nắng Mai', 'Cửa hàng Biển Gió']
const BUYERS = ['Khách Mẫu A', 'Khách Mẫu B', 'Khách Mẫu C', 'Khách Mẫu D', 'Khách Mẫu E']
const PEOPLE = ['Mẫu An', 'Mẫu Bình', 'Mẫu Chi', 'Mẫu Dũng']

export const ORDERS: Order[] = Array.from({ length: 200 }, (_, n) => {
  const [state, tone] = STATES[(n * 7) % STATES.length]!
  return {
    code: `#${24100 - n * 17}`,
    shop: SHOPS[n % SHOPS.length]!,
    buyer: BUYERS[(n * 3) % BUYERS.length]!,
    state,
    tone,
    due: `${String(2 + (n % 26)).padStart(2, '0')}/01/2027`,
    late: tone === 'critical',
    by: PEOPLE[n % PEOPLE.length]!,
    total: `${(18 + ((n * 37) % 160)).toFixed(0)},${String((n * 13) % 100).padStart(2, '0')}`,
  }
})

const TABS = [
  { key: 'orders', label: 'Danh sách' },
  { key: 'parcels', label: 'Kiện hàng' },
  { key: 'reports', label: 'Báo cáo' },
] as const
const VIEWS = ['Đang mở', 'Của tôi', 'Hôm nay', 'Trễ hạn', 'Chờ khách', 'Xong', 'Tất cả']

export function useOrderColumns(): ColumnDef<Order>[] {
  return useMemo(
    () => [
      { id: 'code', accessorKey: 'code', header: 'Đơn' },
      { id: 'shop', accessorKey: 'shop', header: 'Cửa hàng', enableSorting: false },
      { id: 'buyer', accessorKey: 'buyer', header: 'Khách', enableSorting: false },
      { id: 'state', header: 'Trạng thái', enableSorting: false, cell: ({ row }) => <Badge tone={row.original.tone}>{row.original.state}</Badge> },
      { id: 'due', accessorKey: 'due', header: 'Hạn giao', cell: ({ row }) => <span className={row.original.late ? 'font-semibold text-danger' : undefined}>{row.original.due}</span> },
      {
        id: 'by',
        header: 'Người xử lý',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="flex items-center gap-2">
            <Face small name={row.original.by} />
            {row.original.by}
          </span>
        ),
      },
      { id: 'total', header: 'Tiền (USD)', enableSorting: false, cell: ({ row }) => <span className="block text-right mobile:text-left">{row.original.total}</span> },
      { id: 'next', header: '', enableSorting: false, cell: ({ row }) => <Button size="sm" aria-label={`Xử lý đơn ${row.original.code}`}>Xử lý</Button> },
    ],
    [],
  )
}

export function Orders() {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('orders')
  const [view, setView] = useState(0)
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState('')
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set([ORDERS[2]!.code]))
  const [shop, setShop] = useState('Cửa hàng Lá Xanh')
  const columns = useOrderColumns()
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Đơn hàng"
        subtitle="200 đơn, 33 đơn trễ hạn"
        actions={
          <>
            <Button>
              <Download className="size-4" aria-hidden />
              Xuất file
            </Button>
            <Button variant="lead">
              <Plus className="size-4" aria-hidden />
              Tạo đơn
            </Button>
          </>
        }
      />
      <Tabs label="Phần của màn" tabs={TABS} value={tab} onChange={setTab} />
      <div className="flex flex-wrap items-center gap-2">
        <Input aria-label="Tìm đơn" placeholder="Mã đơn, khách" className="w-60 mobile:w-full" />
        <Select aria-label="Cửa hàng" className="w-52 mobile:w-full" value={shop} onChange={(event) => setShop(event.target.value)}>
          <option value="">Mọi cửa hàng</option>
          <option>Cửa hàng Lá Xanh</option>
          <option>Cửa hàng Nắng Mai</option>
        </Select>
        <Tray label="Góc nhìn" options={VIEWS.map((label, key) => ({ key, label }))} value={view} onChange={setView} />
      </div>
      {shop ? <FilterTags tags={[{ key: 'shop', label: `Cửa hàng: ${shop}`, onRemove: () => setShop('') }]} onClearAll={() => setShop('')} /> : null}
      <DataTable
        label="Đơn hàng"
        columns={columns}
        rows={ORDERS.slice((page - 1) * 25, page * 25)}
        total={ORDERS.length}
        page={page}
        pageSize={25}
        onPageChange={setPage}
        getRowId={(row) => row.code}
        density="compact"
        sort={sort}
        onSortChange={setSort}
        selected={picked}
        onSelectedChange={setPicked}
        openRow={ORDERS[5]!.code}
        onOpenRow={() => {}}
        isLate={(row) => row.late}
        totalNoun="đơn"
      />
      {picked.size > 1 ? (
        <BulkBar selected={picked.size} total={ORDERS.length} allMatching={false} onSelectAllMatching={() => setPicked(new Set(ORDERS.map((row) => row.code)))} onClear={() => setPicked(new Set())}>
          <Button size="sm">Giao người xử lý</Button>
        </BulkBar>
      ) : null}
    </div>
  )
}
