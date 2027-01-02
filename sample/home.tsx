import { AlertTriangle, CheckCircle2, Clock, Package } from 'lucide-react'
import { Badge, Button, Card, CardContent, CardHeader, ChartLegend, ColumnChart, Figure, Message, Notice, PageHeader, RankedBars, StackedBar } from '../src'
import { Face } from './frame'
import { ORDERS } from './orders'

const DAYS = [42, 51, 38, 66, 72, 58, 49]

export function Home() {
  const late = ORDERS.filter((row) => row.late).slice(0, 5)
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Trang chủ" subtitle="Thứ Bảy, 02/01/2027" actions={<Button variant="lead">Mở việc tiếp theo</Button>} />
      <Notice tone="warn" title="Hai kiện hàng chưa có mã vận đơn" action={<Button size="sm">Xem kiện</Button>} />
      <div className="grid grid-cols-4 gap-4 mid:grid-cols-2 mobile:gap-3">
        <Figure label="Đơn trễ hạn" icon={AlertTriangle} value="33" unit="đơn" hint="Lâu nhất 4 ngày" tone="act" to="#" />
        <Figure label="Chờ khách trả lời" icon={Clock} value="12" unit="đơn" hint="Nhắc trước 17:00" tone="miss" to="#" />
        <Figure label="Đang sản xuất" icon={Package} value="1.204" unit="món" hint="Kịp hạn cả tuần" to="#" />
        <Figure label="Đã giao hôm nay" icon={CheckCircle2} value="186" unit="đơn" hint="Hôm qua 171" to="#" />
      </div>
      <div className="grid grid-cols-2 items-start gap-5 mid:grid-cols-1">
        <Card>
          <CardHeader title="Việc cần làm trước" aside={<Button variant="ghost" size="sm">Xem cả 33 đơn</Button>} />
          <ul className="m-0 list-none p-0 pb-2">
            {late.map((row) => (
              <li key={row.code} className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 px-5 py-2 text-sm mobile:px-4">
                <a href="#" onClick={(event) => event.preventDefault()} className="inline-flex items-center font-semibold text-(--vet-link-row) mobile:min-h-11">
                  {row.code}
                </a>
                <span className="min-w-0 flex-1 truncate">{row.shop}</span>
                <Badge tone="critical">Trễ hạn</Badge>
                <Button size="sm" aria-label={`Xử lý đơn ${row.code}`}>Xử lý</Button>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Đơn mới 7 ngày" />
          <CardContent>
          <ColumnChart label="Đơn mới 7 ngày" valueHeader="Đơn" columns={DAYS.map((value, n) => ({ key: String(n), label: `${27 + n > 31 ? n - 4 : 27 + n}/${27 + n > 31 ? '01' : '12'}`, value, text: String(value) }))} />
        </CardContent>
        </Card>
        <Card>
          <CardHeader title="Đơn theo trạng thái" />
          <CardContent>
          <StackedBar
            label="Đơn theo trạng thái"
            unit="đơn"
            segments={[
              { key: 'new', label: 'Mới', value: 48, series: 1 },
              { key: 'making', label: 'Đang sản xuất', value: 96, series: 2 },
              { key: 'sent', label: 'Đã gửi', value: 56, series: 3 },
            ]}
          />
          <div className="pt-3">
            <ChartLegend items={[{ label: 'Mới', series: 1 }, { label: 'Đang sản xuất', series: 2 }, { label: 'Đã gửi', series: 3 }]} />
          </div>
          <div className="pt-3">
            <RankedBars label="Cửa hàng nhiều đơn" unit="đơn" places={3} rows={[{ key: 'a', label: 'Cửa hàng Lá Xanh', value: 92 }, { key: 'b', label: 'Cửa hàng Nắng Mai', value: 61 }, { key: 'c', label: 'Cửa hàng Biển Gió', value: 47 }]} />
          </div>
        </CardContent>
        </Card>
        <Card>
          <CardHeader title="Trao đổi mới" />
          <CardContent>
          <div className="flex flex-col gap-3">
            <Message by="Mẫu Bình" at="09:12" avatar={<Face name="Mẫu Bình" />}>Khách đơn #24083 muốn đổi địa chỉ nhận.</Message>
            <Message by="Bạn" at="09:20" own>Đã giữ đơn, chờ khách gửi địa chỉ mới.</Message>
          </div>
        </CardContent>
        </Card>
      </div>
    </div>
  )
}
