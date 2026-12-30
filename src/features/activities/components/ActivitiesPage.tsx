import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { createSession } from '@/features/sessions/services/sessions'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { deleteActivity, listActivities, saveActivity, type Activity } from '../services/activities'
import { Editor } from './Editor'

export function ActivitiesPage() {
  const client = useQueryClient()
  const list = useQuery({ queryKey: ['activities'], queryFn: listActivities })
  const action = useMutation({ mutationFn: (run: () => Promise<void>) => run(), onSettled: () => client.invalidateQueries({ queryKey: ['activities'] }) })
  const navigate = useNavigate()
  const [editing, setEditing] = useState<Activity | 'new'>()
  const [search, setSearch] = useState('')

  if (editing) return <div className="mx-auto max-w-3xl"><Editor activity={editing === 'new' ? undefined : editing} onClose={() => setEditing(undefined)} /></div>
  const shown = list.data?.filter((a) => a.title.toLowerCase().includes(search.trim().toLowerCase())) ?? []

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-semibold">Hoạt động</h1>
        <Button onClick={() => setEditing('new')}>+ Hoạt động</Button>
      </div>
      <input className="min-h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm" type="search" aria-label="Tìm hoạt động" placeholder="Tìm theo tên" value={search} onChange={(e) => setSearch(e.target.value)} />
      {action.isError && <p role="alert" className="text-sm">⚠ {action.error.message}</p>}
      {list.isError ? <Card role="alert"><p className="mb-3">⚠ Không tải được: {list.error.message}</p><Button onClick={() => void list.refetch()}>Thử lại</Button></Card>
        : !list.data ? <p className="text-muted">Đang tải…</p>
        : shown.length === 0 && <p className="text-muted">{list.data.length ? 'Không có hoạt động phù hợp.' : 'Chưa có hoạt động nào.'}</p>}
      {shown.map((a) => (
        <Card key={a.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
          <span className="mr-auto">{a.title} <span className="text-muted">· {a.config.questions.length} câu</span></span>
          <button type="button" className="text-brand underline" onClick={() => setEditing(a)}>Sửa</button>
          <button type="button" className="font-semibold text-brand underline" disabled={action.isPending}
            onClick={() => action.mutate(async () => { await navigate(`/host/${await createSession(a.title, a.config.questions)}`) })}>▶ Chơi</button>
          <button type="button" className="underline" disabled={action.isPending} onClick={() => action.mutate(() => saveActivity({ title: `${a.title.slice(0, 190)} (bản sao)`, config: a.config }))}>Nhân bản</button>
          <button type="button" className="underline" disabled={action.isPending} onClick={() => window.confirm(`Xóa “${a.title}”? Bản đã chèn vào bài giảng vẫn giữ nguyên.`) && action.mutate(() => deleteActivity(a.id))}>Xóa</button>
        </Card>
      ))}
    </div>
  )
}
