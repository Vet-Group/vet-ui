import { Notice } from './ui/notice'
import { Button } from './ui/button'
import { isOutcomeUnknown, type UiError } from '../lib/errors'
import { LOGIN_URL } from '../lib/session'

/**
 * A failure in the server's words, what happened, why and what to do next (V5.1 TN-10.5), never a bare code. `written` says whether the
 * action left anything behind: every action here is all or nothing, so the default is that nothing was written. After a
 * write with no answer that is not known, and pressing again could write twice: the notice asks to look first.
 */
export function ErrorNotice({ error, written = false, onRetry }: { error: UiError; written?: boolean; onRetry?: () => void }) {
  const needsLogin = error.kind === 'session'
  const unknown = !written && isOutcomeUnknown(error)
  return (
    <Notice
      tone="danger"
      title={written && !needsLogin ? 'Mới ghi được một phần' : error.title}
      action={
        needsLogin ? (
          <Button size="sm" asChild>
            <a href={LOGIN_URL}>Đăng nhập lại</a>
          </Button>
        ) : onRetry ? (
          <Button size="sm" onClick={onRetry}>Thử lại</Button>
        ) : undefined
      }
    >
      <span data-http-status={error.status || undefined}>{error.detail ?? (unknown ? 'Chưa nhận được trả lời của máy chủ.' : 'Chưa có chi tiết từ máy chủ.')}</span>
      <span className="mt-1 block">
        {needsLogin
          ? 'Đăng nhập lại rồi làm lại thao tác; chưa có gì được ghi.'
          : written
          ? 'Một phần đã được ghi. Tải lại danh sách để xem tình trạng hiện tại rồi báo người quản trị.'
          : unknown
          ? 'Chưa rõ thao tác đã được ghi hay chưa. Kiểm tra lại trong danh sách trước khi bấm lại.'
          : onRetry
          ? 'Chưa có gì được ghi. Bấm Thử lại; nếu vẫn lỗi, báo người quản trị kèm giờ xảy ra.'
          : 'Chưa có gì được ghi. Sửa rồi bấm lại; nếu vẫn lỗi, báo người quản trị kèm giờ xảy ra.'}
      </span>
    </Notice>
  )
}
