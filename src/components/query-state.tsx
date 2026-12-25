import type { ReactNode } from 'react'
import { Button } from './ui/button'
import { Notice } from './ui/notice'
import { Skeleton } from './ui/skeleton'
import type { Query } from '../lib/frappe-core'
import { LOGIN_URL, requestUrl } from '../lib/session'

export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Đang tải" className="animate-appear-late flex flex-col gap-3 p-4">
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
      action={onRetry ? <Button size="sm" className="mobile:h-11" onClick={onRetry}>Thử lại</Button> : null}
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
  access,
}: {
  query: Query<T>
  children: (data: T) => ReactNode
  rows?: number
  /** What a person lacks when the server refuses (403), in the app's words, e.g. a permission or a role. */
  access?: string
}) {
  if (query.offline) return <OfflineNotice onRetry={query.reload} />
  if (query.error) {
    const { error } = query
    const needsLogin = error.kind === 'session'
    if (error.kind === 'permission') {
      return (
        <Notice
          tone="info"
          title="Bạn chưa có quyền xem phần này"
          action={
            <Button size="sm" className="mobile:h-11" asChild>
              <a href={requestUrl()}>Gửi đề nghị</a>
            </Button>
          }
        >
          <span data-http-status={error.status} />
          {error.detail ? `${error.detail} ` : ''}
          {access ? `Tài khoản này còn thiếu quyền: ${access}. ` : ''}Người quản trị ERP cấp quyền này. Bấm Gửi đề nghị, ghi việc bạn cần làm ở màn này.
        </Notice>
      )
    }
    return (
      <Notice
        tone="danger"
        title={error.title}
        action={
          needsLogin ? (
            <Button size="sm" className="mobile:h-11" asChild>
              <a href={LOGIN_URL}>Đăng nhập lại</a>
            </Button>
          ) : (
            <Button size="sm" className="mobile:h-11" onClick={query.reload}>Thử lại</Button>
          )
        }
      >
        <span data-http-status={error.status || undefined}>{error.detail ?? 'Máy chủ chưa trả lời được.'}</span>{' '}
        {needsLogin ? 'Đăng nhập lại để xem tiếp.' : 'Bấm Thử lại sau ít phút; nếu vẫn lỗi, báo người quản trị kèm giờ xảy ra.'}
      </Notice>
    )
  }
  if (query.loading || query.data === null) return <LoadingRows rows={rows} />
  return <>{children(query.data)}</>
}
