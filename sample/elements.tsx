import { AlertTriangle, Bell, CalendarDays, CheckCircle2, Clock, Download, MoreHorizontal, Package, Paperclip, Pencil, Plus, Search, Send, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  ActionToast, Badge, Button, Card, CardContent, CardHeader, ChartLegend, Checkbox, chipClass, ColumnChart, Combobox, DateRangePicker, DataTable, Dialog, DialogBody, DialogContent, DialogFooter, DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger, EmptyState, ErrorNotice, Field, FieldRow, Figure, FilterTags, Input, Kbd, Kind, Message, Notice, Option, Popover, PopoverContent, PopoverTrigger, RankedBars, SearchBox, Select, Skeleton,
  StackedBar, SuccessToast, Switch, TablePager, Tabs, Textarea, Tick, Tooltip, Tray, type Tone,
} from '../src'
import { Face, Foot, Menu, Top, type Theme } from './frame'
import { ORDERS, useOrderColumns } from './orders'

/** The states a picture cannot make by itself: the sample's second sheet reads these classes as the real ones (build.mjs). */
const FORCED = [
  ['', 'Thường'],
  ['is-hover', 'Rê chuột'],
  ['is-press', 'Bấm'],
  ['is-focus', 'Bàn phím'],
] as const

function Part({ name, note, wide = false, children }: { name: string; note?: string; wide?: boolean; children: ReactNode }) {
  return (
    <Card className={wide ? 'col-span-full' : undefined} data-part={name}>
      <CardHeader title={name} />
      <CardContent>
      {note ? <p className="m-0 mb-3 max-w-prose text-sm text-secondary">{note}</p> : null}
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
      </CardContent>
    </Card>
  )
}
const Row = ({ children }: { children: ReactNode }) => <div className="flex min-w-0 flex-wrap items-center gap-2.5">{children}</div>
const Word = ({ children }: { children: ReactNode }) => <span className="w-24 shrink-0 text-label text-secondary mobile:w-full">{children}</span>

const BUTTONS = [
  ['lead', 'Lưu thay đổi', 'Chính'],
  ['primary', 'Duyệt và gửi', 'Chốt việc'],
  ['secondary', 'Xuất file', 'Phụ'],
  ['ghost', 'Xem thêm', 'Nhẹ'],
  ['danger', 'Xoá đơn', 'Nguy hiểm'],
] as const
const TONES: [Tone, string][] = [
  ['info', 'Mới'],
  ['review', 'Đang làm'],
  ['warn', 'Chờ khách'],
  ['success', 'Đã giao'],
  ['critical', 'Trễ hạn'],
  ['neutral', 'Tạm dừng'],
]
const SHOPS = ['Cửa hàng Lá Xanh', 'Cửa hàng Nắng Mai', 'Cửa hàng Biển Gió', 'Cửa hàng Đồi Cỏ', 'Cửa hàng Sao Mai', 'Cửa hàng Mưa Rào'].map((label, n) => ({ value: String(n), label, detail: `Mã mẫu ${n + 1}`, disabled: n === 4 }))
const CODE = ORDERS[0]!.code
const PRESETS = [
  { label: '7 ngày qua', from: '2026-12-27', to: '2027-01-02' },
  { label: 'Hôm nay', from: '2027-01-02', to: '2027-01-02' },
]
const VIEWS = ['Đang mở', 'Của tôi', 'Hôm nay', 'Trễ hạn', 'Chờ khách', 'Xong', 'Tất cả']

function Buttons() {
  return (
    <Part name="Nút" wide note="Navy cho việc chính, đỏ chỉ cho chốt việc và xoá. Không viền: nền, ánh sáng mép trên và bóng nhẹ.">
      <div className="overflow-x-auto pb-1">
        <div className="grid min-w-3xl grid-cols-[6rem_repeat(6,auto)] items-center justify-items-start gap-x-4 gap-y-3">
          <span />
          {FORCED.map(([state, word]) => (
            <span key={state} className="text-label text-secondary">{word}</span>
          ))}
          <span className="text-label text-secondary">Đang chạy</span>
          <span className="text-label text-secondary">Tắt</span>
          {BUTTONS.map(([variant, words, kind]) => [
            <span key={variant} className="text-label text-secondary">{kind}</span>,
            ...FORCED.map(([state]) => (
              <Button key={variant + state} variant={variant} className={state}>{words}</Button>
            )),
            <Button key={`${variant}-busy`} variant={variant} loading>{words}</Button>,
            <Button key={`${variant}-off`} variant={variant} disabled>{words}</Button>,
          ])}
          <span className="text-label text-secondary">Biểu tượng</span>
          {FORCED.map(([state]) => (
            <Button key={state} size="icon" className={state} aria-label="Sửa"><Pencil className="size-4" aria-hidden /></Button>
          ))}
          <Button size="icon" loading aria-label="Đang lưu" />
          <Button size="icon" disabled aria-label="Sửa"><Pencil className="size-4" aria-hidden /></Button>
        </div>
      </div>
      <Row>
        <Word>Cỡ</Word>
        <Button size="sm" variant="lead">Nhỏ</Button>
        <Button variant="lead">Vừa</Button>
        <Button size="lg" variant="lead"><Plus className="size-4" aria-hidden />Lớn, cho ngón tay</Button>
        <Button variant="ink">Đang chọn</Button>
      </Row>
    </Part>
  )
}

function Fields() {
  const [shop, setShop] = useState('1')
  const [range, setRange] = useState({ from: '2026-12-27', to: '2027-01-02' })
  const [text, setText] = useState('')
  return (
    <Part name="Ô nhập" wide note="Nền giếng nhạt, mép dưới 3:1 để nhận ra là ô nhập; viền xanh chỉ hiện khi dùng bàn phím hoặc đang gõ.">
      <div className="grid grid-cols-4 gap-x-4 gap-y-5 mid:grid-cols-2 mobile:grid-cols-1!">
        <Field label="Thường" hint="Dòng gợi ý"><Input placeholder="Mã đơn, khách" /></Field>
        <Field label="Rê chuột"><Input className="is-hover" defaultValue={CODE} /></Field>
        <Field label="Đang gõ"><Input className="is-focus" defaultValue={CODE} /></Field>
        <Field label="Lỗi" error={`Nhập mã đơn, ví dụ ${CODE}`}><Input defaultValue="24-1" /></Field>
        <Field label="Bắt buộc" required><Input defaultValue="Khách Mẫu A" /></Field>
        <Field label="Chỉ đọc"><Input readOnly defaultValue="Khách Mẫu A" /></Field>
        <Field label="Tắt"><Input disabled defaultValue="Khách Mẫu A" /></Field>
        <div className="flex flex-col gap-2"><span className="text-label font-medium">Tìm</span><SearchBox label="Tìm đơn" placeholder="Tìm đơn" value={text} onSearch={setText} /></div>
        <Field label="Chọn một"><Select defaultValue="b"><option value="a">Chưa giao</option><option value="b">Đang giao</option><option value="c">Đã giao</option></Select></Field>
        <Field label="Chọn có gõ tìm"><Combobox options={SHOPS} value={shop} onChange={setShop} /></Field>
        <div className="flex flex-col items-start gap-2"><span className="text-label font-medium">Khoảng ngày</span><Popover><PopoverTrigger asChild><Button><CalendarDays className="size-4" aria-hidden />27/12 – 02/01</Button></PopoverTrigger><PopoverContent><DateRangePicker {...range} today="2027-01-02" presets={PRESETS} onChange={setRange} /></PopoverContent></Popover></div>
        <Field label="Một ngày"><Input type="date" defaultValue="2027-01-02" /></Field>
        <Field label="Ghi chú" className="col-span-2 mobile:col-span-1"><Textarea defaultValue="Giao trước 17:00, gọi trước khi đến." /></Field>
      </div>
    </Part>
  )
}

function Choices() {
  const [on, setOn] = useState(true)
  const [tick, setTick] = useState(true)
  const [tab, setTab] = useState('list')
  const [view, setView] = useState(3)
  const [chip, setChip] = useState('late')
  return (
    <>
      <Part name="Chọn">
        <Row>
          <Word>Ô đánh dấu</Word>
          <Checkbox aria-label="Chưa chọn" />
          <Checkbox aria-label="Rê chuột" className="is-hover" />
          <Checkbox aria-label="Đã chọn" checked={tick} onCheckedChange={(next) => setTick(next === true)} />
          <Checkbox aria-label="Chọn một phần" checked="indeterminate" />
          <Checkbox aria-label="Bàn phím" checked className="is-focus" />
          <Checkbox aria-label="Tắt" disabled />
        </Row>
        <Row>
          <Word>Chọn một</Word>
          <label className="inline-flex min-h-8 items-center gap-2 text-sm"><Tick type="radio" name="pay" defaultChecked />Trả sau</label>
          <label className="inline-flex min-h-8 items-center gap-2 text-sm"><Tick type="radio" name="pay" />Trả trước</label>
          <label className="inline-flex min-h-8 items-center gap-2 text-sm"><Tick type="radio" name="pay" disabled />Không dùng được</label>
        </Row>
        <Row>
          <Word>Công tắc</Word>
          <Switch aria-label="Nhận thông báo" checked={on} onClick={() => setOn(!on)} />
          <Switch aria-label="Đang tắt" checked={false} />
          <Switch aria-label="Không đổi được" checked={false} disabled />
        </Row>
        <div className="grid grid-cols-2 gap-2 mobile:grid-cols-1">
          <Option name="way" label="Gửi lại" detail="Kho gửi món mới" defaultChecked />
          <Option name="way" label="Hoàn tiền" detail="Cần quản lý duyệt" />
          <Option name="way" label="Đổi cỡ" detail="Hết hàng cỡ này" disabled />
        </div>
      </Part>
      <Part name="Tab, khay, nút lọc">
        <Tabs label="Phần của màn" value={tab} onChange={setTab} tabs={[{ key: 'list', label: 'Danh sách' }, { key: 'parcels', label: 'Kiện hàng' }, { key: 'notes', label: 'Ghi chú' }, { key: 'reports', label: 'Báo cáo' }]} />
        <div className="max-w-sm"><Tray label="Góc nhìn" options={VIEWS.map((label, key) => ({ key, label }))} value={view} onChange={setView} /></div>
        <Row>
          {[['all', 'Tất cả'], ['late', 'Trễ hạn'], ['mine', 'Của tôi']].map(([key, label]) => (
            <button key={key} type="button" aria-pressed={chip === key} onClick={() => setChip(key as string)} className={chipClass(chip === key)}>{label}</button>
          ))}
          <button type="button" aria-pressed="false" className={chipClass(false, 'is-hover')}>Rê chuột</button>
          <button type="button" aria-pressed="false" className={chipClass(false, 'is-focus')}>Bàn phím</button>
          <button type="button" disabled className={chipClass(false)}>Tắt</button>
        </Row>
        <FilterTags tags={[{ key: 'a', label: 'Cửa hàng: Lá Xanh', onRemove: () => {} }, { key: 'b', label: 'Hạn: hôm nay', onRemove: () => {} }]} onClearAll={() => {}} />
      </Part>
      <Part name="Thẻ trạng thái" note="Chỉ trạng thái có màu, kèm chấm và chữ. Nơi bán, nhóm hàng là chữ thường.">
        <Row>{TONES.map(([tone, words]) => <Badge key={tone} tone={tone}>{words}</Badge>)}</Row>
        <Row><Badge tone="critical" dot>Thiếu địa chỉ</Badge><Badge tone="warn" dot>Chưa in</Badge><Kind value="Cốc sứ" /><Kbd>Ctrl K</Kbd></Row>
      </Part>
    </>
  )
}

function Figures() {
  return (
    <div className="col-span-full grid grid-cols-4 gap-4 mid:grid-cols-2 mobile:gap-3">
      <Figure label="Trễ hạn" icon={AlertTriangle} value="33" unit="đơn" hint="Lâu nhất 4 ngày" tone="act" to="#" />
      <Figure label="Chờ khách" icon={Clock} value="12" unit="đơn" hint="Nhắc trước 17:00" tone="miss" to="#" />
      <Figure label="Đang làm" icon={Package} value="1.204" unit="món" hint="Kịp hạn cả tuần" to="#" />
      <Figure label="Đã giao" icon={CheckCircle2} value="186" unit="đơn" hint="Hôm qua 171" />
    </div>
  )
}

function Table() {
  const columns = useOrderColumns()
  const rows = ORDERS.slice(0, 6)
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set([rows[1]!.code]))
  const [page, setPage] = useState(2)
  return (
    <Part name="Bảng và lật trang" wide note="Dòng thường, đã chọn, đang rê chuột, trễ hạn, đang mở. Chỉ giữa các dòng có vạch rất nhạt.">
      <DataTable
        label="Bảng mẫu"
        columns={columns}
        rows={rows}
        total={128}
        page={page}
        pageSize={25}
        onPageChange={setPage}
        getRowId={(row) => row.code}
        density="compact"
        sort="due asc"
        onSortChange={() => {}}
        selected={picked}
        onSelectedChange={setPicked}
        openRow={rows[5]!.code}
        onOpenRow={() => {}}
        isLate={(row) => row.late}
        rowClassName={(row) => (row === rows[2] ? 'is-hover' : undefined)}
        totalNoun="đơn"
      />
      <Row><Word>Trên thanh</Word><TablePager label="mẫu" page={page} total={128} pageSize={25} onPageChange={setPage} compact /></Row>
    </Part>
  )
}

function Opens() {
  const [open, setOpen] = useState<'center' | 'right' | 'bottom' | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  return (
    <>
      <Part name="Mở ra trên trang" note="Mỗi lúc chỉ một lớp kính: danh sách hoặc hộp nhỏ. Hộp thoại, ngăn kéo và thông báo là nền đặc.">
        <Row>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button><MoreHorizontal className="size-4" aria-hidden />Danh sách lệnh</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem><Pencil className="size-4" aria-hidden />Sửa đơn</DropdownMenuItem>
              <DropdownMenuItem><Download className="size-4" aria-hidden />Tải file</DropdownMenuItem>
              <DropdownMenuItem disabled>Gộp đơn</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-danger"><Trash2 className="size-4" aria-hidden />Xoá đơn</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button onClick={() => setOpen('center')}>Hộp thoại</Button>
          <Button onClick={() => setOpen('right')}>Ngăn kéo</Button>
          <Button onClick={() => setOpen('bottom')}>Ngăn từ dưới</Button>
          <Button onClick={() => setToast(`Đã lưu đơn ${CODE}`)}>Thông báo ngắn</Button>
          <Tooltip text="Gửi lại cho khách"><Button size="icon" aria-label="Gửi lại"><Send className="size-4" aria-hidden /></Button></Tooltip>
        </Row>
        <div className="grid grid-cols-[minmax(0,14rem)_minmax(0,1fr)] items-start gap-4 mobile:grid-cols-1">
          <div data-still className="vet-float p-1.5 text-sm">
            {['Sửa đơn', 'Tải file', 'Gộp đơn'].map((word, at) => (
              <div key={word} data-highlighted={at === 1 ? '' : undefined} data-disabled={at === 2 ? '' : undefined} className="vet-float-row px-2.5 py-1.5">{word}</div>
            ))}
          </div>
          <div className="flex flex-col items-start gap-3">
            <div data-still className="vet-float"><DateRangePicker from="2027-01-01" to="2027-01-02" today="2027-01-02" presets={PRESETS} onChange={() => {}} /></div>
            <div data-still className="vet-dark flex items-center gap-3 px-4 py-2.5 text-sm"><CheckCircle2 className="size-4" aria-hidden />Đã lưu đơn {CODE}<Button variant="ghost" size="sm">Hoàn tác</Button></div>
            <span data-still className="vet-tip static!">Gửi lại cho khách</span>
          </div>
        </div>
      </Part>
      <Dialog open={open !== null} onOpenChange={() => setOpen(null)}>
        <DialogContent title={`Giữ đơn ${CODE}`} description="Kho dừng đơn đến khi có địa chỉ mới." placement={open ?? 'center'}>
          <DialogBody>
            <Field label="Lý do"><Select defaultValue="a"><option value="a">Chờ địa chỉ mới</option><option value="b">Chờ thanh toán</option></Select></Field>
            <Field label="Ghi chú"><Textarea /></Field>
            <FieldRow label="Hạn giao" tone="warn">04/01/2027, còn 2 ngày</FieldRow>
          </DialogBody>
          <DialogFooter>
            <Button onClick={() => setOpen(null)}>Để sau</Button>
            <Button variant="lead" onClick={() => setOpen(null)}>Giữ đơn</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <SuccessToast text={toast} onClose={() => setToast(null)} />
      <ActionToast toast={null} onNext={() => {}} onClose={() => {}} />
    </>
  )
}

function States() {
  return (
    <>
      <Part name="Trống, tải, lỗi">
        <EmptyState title="Chưa có đơn nào" action={<Button variant="lead"><Plus className="size-4" aria-hidden />Tạo đơn</Button>}>Đơn mới của cửa hàng hiện ở đây.</EmptyState>
        <div className="flex flex-col gap-2.5" aria-label="Đang tải" role="status"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /></div>
        <ErrorNotice error={{ kind: 'server', status: 500, title: 'Không tải được danh sách', detail: 'Máy chủ không trả lời.' }} onRetry={() => {}} />
      </Part>
      <Part name="Lời nhắn trên trang">
        <Notice tone="danger" title="Chưa gửi được 2 đơn">Xem lại địa chỉ rồi gửi lại.</Notice>
        <Notice tone="warn" title="Sắp hết hạn giao" action={<Button size="sm">Xem</Button>} />
        <Notice tone="success" title="Đã nhập 128 đơn" />
        <Notice tone="info" title="Kho nghỉ ngày 03/01" />
      </Part>
    </>
  )
}

function Talk() {
  return (
    <Part name="Trao đổi và ô viết">
      <div className="flex flex-col gap-3">
        <Message by="Khách Mẫu A" at="09:05" avatar={<Face name="Khách Mẫu A" />}>Mình muốn đổi địa chỉ nhận hàng.</Message>
        <Message by="Bạn" at="09:12" own>Bạn gửi giúp địa chỉ mới, đơn đang được giữ lại.</Message>
        <Message by="Mẫu Bình" at="09:13" own inside>Kho đã dừng đơn, chờ đến 17:00.</Message>
      </div>
      <div className="vet-writer flex flex-col gap-1 p-2">
        <Textarea aria-label="Viết trả lời" rows={2} placeholder="Viết trả lời" />
        <div className="flex flex-wrap items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Đính kèm"><Paperclip className="size-4" aria-hidden /></Button><Button variant="ghost" size="icon" aria-label="Tìm câu mẫu"><Search className="size-4" aria-hidden /></Button>
          <span className="ml-auto flex items-center gap-2"><Button variant="primary"><Send className="size-4" aria-hidden />Gửi</Button></span>
        </div>
      </div>
    </Part>
  )
}

function Charts() {
  return (
    <Part name="Biểu đồ" note="Màu theo bộ đã đo cho người mù màu; chữ luôn nằm cạnh màu.">
      <ColumnChart label="Đơn 7 ngày" valueHeader="Đơn" columns={[42, 51, 38, 66, 72, 58, 49].map((value, n) => ({ key: String(n), label: `Ngày ${n + 1}`, value, text: String(value) }))} />
      <StackedBar label="Trạng thái" unit="đơn" segments={[{ key: '1', label: 'Mới', value: 48, series: 1 }, { key: '2', label: 'Đang làm', value: 96, series: 2 }, { key: '3', label: 'Đã gửi', value: 56, series: 3 }]} />
      <ChartLegend items={[{ label: 'Mới', series: 1 }, { label: 'Đang làm', series: 2 }, { label: 'Đã gửi', series: 3 }]} />
      <RankedBars label="Cửa hàng" unit="đơn" places={3} rows={[{ key: 'a', label: 'Lá Xanh', value: 92 }, { key: 'b', label: 'Nắng Mai', value: 61 }, { key: 'c', label: 'Biển Gió', value: 47 }]} />
    </Part>
  )
}

function Frames({ theme, onTheme }: { theme: Theme; onTheme: (next: Theme) => void }) {
  return (
    <>
      <Part name="Thanh bên" wide note="Nền sáng, chữ đậm. Mục đang mở là khối đỏ duy nhất.">
        <Menu at="Đơn hàng" className="static! m-0! flex! h-160!" />
      </Part>
      <Part name="Thanh trên và thanh dưới điện thoại" wide>
        <div className="[&_.vet-bar]:static"><Top path={['Bán hàng', 'Đơn hàng']} theme={theme} onTheme={onTheme} /></div>
        <div className="max-w-sm"><Foot at="Đơn hàng" className="static! flex!" /></div>
      </Part>
    </>
  )
}

export function Elements({ theme, onTheme }: { theme: Theme; onTheme: (next: Theme) => void }) {
  return (
    <main id="main" className="mx-auto grid max-w-(--vet-content-max) grid-cols-2 items-start gap-5 p-6 mid:grid-cols-1 mobile:p-4 mobile:pb-8">
      <div className="col-span-full flex items-center gap-3"><Bell className="size-5 text-icon" aria-hidden /><h1 className="m-0">Bộ element</h1></div>
      <Buttons />
      <Fields />
      <Choices />
      <Opens />
      <Figures />
      <Table />
      <States />
      <Talk />
      <Charts />
      <Frames theme={theme} onTheme={onTheme} />
    </main>
  )
}
