import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { supabase } from '@/lib/supabase/client'
import { useConnection } from '../hooks/useConnection'

export function ConnectionStatus() {
  const { isFetching, isError, error, refetch } = useConnection()
  return (
    <Card aria-live="polite">
      <h2 className="font-semibold">Kết nối dữ liệu</h2>
      {!supabase ? (
        <p className="mt-1 text-sm text-muted">Chưa cấu hình Supabase. Điền URL và anon key vào tệp .env.local rồi chạy lại.</p>
      ) : isFetching ? (
        <p className="mt-1 text-sm text-muted">Đang kiểm tra…</p>
      ) : isError ? (
        <div className="mt-1 space-y-3 text-sm">
          <p>Không kết nối được: {error.message}</p>
          <Button onClick={() => void refetch()}>Thử lại</Button>
        </div>
      ) : (
        <p className="mt-1 text-sm">Đã kết nối Supabase.</p>
      )}
    </Card>
  )
}
