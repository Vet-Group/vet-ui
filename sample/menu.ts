import { Boxes, ClipboardList, Headset, Home, ShoppingCart, Truck, type LucideIcon } from 'lucide-react'

/** The entries of the menu of the sample: made-up, as everything else in it. */
export interface MenuWords {
  brand: string
  group: string
  commons: { label: string; icon: LucideIcon; count?: number }[]
  areas: { label: string; icon: LucideIcon; series: number }[]
  area: string
  screens: { label: string; heading?: string }[]
  foot: string
}

export const MENU: MenuWords = {
  brand: 'Sample',
  group: 'Example Co.',
  commons: [
    { label: 'Trang chủ', icon: Home },
    { label: 'Công việc', icon: ClipboardList, count: 16 },
  ],
  areas: [
    { label: 'Bán hàng', icon: ShoppingCart, series: 1 },
    { label: 'Kho', icon: Boxes, series: 2 },
    { label: 'Giao hàng', icon: Truck, series: 4 },
    { label: 'Hỗ trợ', icon: Headset, series: 5 },
  ],
  area: 'Bán hàng',
  screens: [{ label: 'Tổng quan' }, { label: 'Đơn hàng' }, { label: 'Khách hàng' }, { label: 'Sản phẩm' }, { label: 'Báo cáo' }],
  foot: 'Góp ý',
}
