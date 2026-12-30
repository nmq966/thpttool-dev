import { useMutation, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { updateRow, type Block } from '@/features/lesson-builder/services/builder'
import { listActivities } from '../services/activities'

export function ActivityBlockEditor({ block, onSaved }: { block: Block; onSaved: () => Promise<unknown> }) {
  const list = useQuery({ queryKey: ['activities'], queryFn: listActivities })
  const save = useMutation({
    mutationFn: (id: string) => {
      const a = list.data!.find((x) => x.id === id)!
      return updateRow('lesson_blocks', block.id, { content: { source_id: a.id, title: a.title, questions: a.config.questions } })
    },
    onSettled: onSaved,
  })
  return (
    <div className="space-y-2 rounded-lg border border-line p-3 text-sm">
      <label className="block">{block.content.title ? 'Chép lại từ thư viện' : 'Chọn hoạt động'}
        <select className="min-h-10 w-full rounded-lg border border-line bg-bg px-3" value="" disabled={save.isPending || !list.data} onChange={(e) => e.target.value && save.mutate(e.target.value)}>
          <option value="">— Chọn —</option>
          {list.data?.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
        </select>
      </label>
      {block.content.title && <p className="text-muted">Đã chèn bản chụp “{block.content.title}”. Sửa bản gốc không đổi bản này.</p>}
      <Link to="/activities" className="text-brand underline">Mở thư viện hoạt động</Link>
      {(save.error ?? list.error) && <p role="alert">⚠ {(save.error ?? list.error)!.message}</p>}
    </div>
  )
}
