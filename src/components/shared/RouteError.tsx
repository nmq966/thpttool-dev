import { useRouteError } from 'react-router'
import { Button } from '@/components/ui/button'

export function RouteError() {
  const error = useRouteError()
  console.error(error)
  return (
    <div role="alert" className="space-y-3 p-8">
      <h1 className="text-2xl font-semibold">Trang này gặp lỗi</h1>
      <p className="text-muted">Tải lại trang để thử lần nữa.</p>
      <Button onClick={() => window.location.reload()}>Tải lại trang</Button>
    </div>
  )
}
