import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page-header'
import { Button } from '../components/ui/button'

export function NotFound() {
  return (
    <div>
      <PageHeader title="Không tìm thấy màn này" subtitle="Đường dẫn không tồn tại hoặc chưa có trong VET Workspace." />
      <Button variant="primary" asChild>
        <Link to="/">Về Trang chủ</Link>
      </Button>
    </div>
  )
}
