import { Notice } from './ui/notice'
import { Button } from './ui/button'
import type { UiError } from '../lib/errors'
import { LOGIN_URL } from '../lib/session'

/**
 * A failure in the server's words, and what to do next (UX-06). The HTTP status stays in
 * `data-http-status` for support, out of the sentence. `written` says whether the
 * action left anything behind: every action here is all or nothing, so the default is that nothing was written.
 */
export function ErrorNotice({ error, written = false }: { error: UiError; written?: boolean }) {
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
        ) : undefined
      }
    >
      {error.detail ?? 'Chưa có chi tiết từ máy chủ.'}
      <span className="mt-1 block" data-http-status={error.status || undefined}>
        {needsLogin
          ? 'Đăng nhập lại rồi làm lại thao tác; chưa có gì được ghi.'
          : written
          ? 'Một phần đã được ghi. Tải lại danh sách để xem tình trạng hiện tại rồi báo người quản trị.'
          : 'Chưa có gì được ghi. Sửa rồi bấm lại; nếu vẫn lỗi, báo người quản trị kèm giờ xảy ra.'}
      </span>
    </Notice>
  )
}
