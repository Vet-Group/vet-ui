import type { ReactNode } from 'react'
import { Button } from './ui/button'
import { Notice } from './ui/notice'
import { Skeleton } from './ui/skeleton'
import type { Query } from '../lib/frappe-core'
import { LOGIN_URL } from '../lib/session'

export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Đang tải" className="flex flex-col gap-3 p-4">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-10" />
      ))}
    </div>
  )
}

/** What a data screen shows instead of data while offline: no number, no row, only the reason. */
export function OfflineNotice({ onRetry }: { onRetry?: () => void }) {
  return (
    <Notice
      tone="offline"
      title="Không có mạng"
      action={onRetry ? <Button size="sm" onClick={onRetry}>Thử lại</Button> : null}
    >
      Màn này cần kết nối để cho số liệu đúng, nên chưa hiện gì. Dữ liệu sẽ tự tải lại khi có mạng.
    </Notice>
  )
}

/**
 * One place for the loading, offline and error states of a query so no screen swallows a failure.
 * `children` renders only with fresh data.
 */
export function QueryState<T>({
  query,
  children,
  rows,
}: {
  query: Query<T>
  children: (data: T) => ReactNode
  rows?: number
}) {
  if (query.offline) return <OfflineNotice onRetry={query.reload} />
  if (query.error) {
    const { error } = query
    const needsLogin = error.kind === 'session'
    return (
      <Notice
        tone="danger"
        title={error.title}
        action={
          needsLogin ? (
            <Button size="sm" asChild>
              <a href={LOGIN_URL}>Đăng nhập lại</a>
            </Button>
          ) : (
            <Button size="sm" onClick={query.reload}>Thử lại</Button>
          )
        }
      >
        {error.detail ?? 'Tải lại sau ít phút; nếu vẫn lỗi, báo người quản trị kèm giờ xảy ra.'}
        {error.status ? <span className="ml-1 font-mono text-[12.5px]">(HTTP {error.status})</span> : null}
      </Notice>
    )
  }
  if (query.loading || query.data === null) return <LoadingRows rows={rows} />
  return <>{children(query.data)}</>
}
