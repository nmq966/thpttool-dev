import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { ConnectionStatus } from './ConnectionStatus'

const widgets = [
  { title: 'Bài giảng gần đây', empty: 'Chưa có bài giảng.', to: '/lessons' },
  { title: 'Lớp học', empty: 'Chưa có lớp nào.', to: '/classes' },
  { title: 'Hoạt động', empty: 'Chưa có hoạt động.', to: '/activities' },
  { title: 'Kết quả cần xem', empty: 'Chưa có kết quả.', to: '/analytics' },
]

export function DashboardPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <h1 className="text-2xl font-semibold">Tổng quan</h1>
      <ConnectionStatus />
      <div className="grid gap-4 sm:grid-cols-2">
        {widgets.map((w) => (
          <Card key={w.title}>
            <h2 className="font-semibold">{w.title}</h2>
            <p className="my-2 text-sm text-muted">{w.empty}</p>
            <Link to={w.to} className="text-sm text-brand underline">Mở {w.title.toLowerCase()}</Link>
          </Card>
        ))}
      </div>
    </div>
  )
}
