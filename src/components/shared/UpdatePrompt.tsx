import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '@/components/ui/button'

/** Không tự reload: người dùng chọn thời điểm, tránh ngắt lúc soạn hoặc trình chiếu. */
export function UpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW()
  if (!needRefresh) return null
  return (
    <div data-update-prompt role="status" className="fixed inset-x-4 bottom-4 z-30 ml-auto flex max-w-sm items-center gap-3 rounded-xl border border-line bg-surface p-4 shadow-lg">
      <span className="mr-auto text-sm">Có phiên bản mới.</span>
      <button type="button" className="text-sm underline" onClick={() => setNeedRefresh(false)}>Để sau</button>
      <Button onClick={() => void updateServiceWorker(true)}>Tải lại</Button>
    </div>
  )
}
