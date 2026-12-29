import { useState, type ReactNode } from 'react'
import { useLessonMutation } from '../hooks/useLessons'
import { deleteRow, duplicateLesson, renameRow, type Table } from '../services/lessons'

export const field = 'min-h-10 rounded-lg border border-line bg-bg px-3 text-sm'

export function Row({ table, id, title, label }: { table: Table; id: string; title: string; label: ReactNode }) {
  const [draft, setDraft] = useState<string | null>(null)
  const action = useLessonMutation()
  return (
    <div className="flex flex-wrap items-center gap-3 py-1">
      {draft === null ? (
        <>
          <span className="mr-auto">{label}</span>
          <button type="button" className="text-sm text-brand underline" onClick={() => setDraft(title)}>Đổi tên</button>
          {table === 'lessons' && (
            <button type="button" className="text-sm text-brand underline disabled:opacity-50" disabled={action.isPending}
              onClick={() => action.mutate(() => duplicateLesson(id))}>{action.isPending ? 'Đang xử lý…' : 'Nhân bản'}</button>
          )}
          <button type="button" className="text-sm underline" disabled={action.isPending}
            onClick={() => window.confirm(`Xóa "${title}"?`) && action.mutate(() => deleteRow(table, id))}>Xóa</button>
        </>
      ) : (
        <form className="flex flex-1 flex-wrap gap-2" onSubmit={(e) => {
          e.preventDefault()
          action.mutate(() => renameRow(table, id, draft.trim()), { onSuccess: () => setDraft(null) })
        }}>
          <input className={`${field} flex-1`} aria-label="Tên mới" autoFocus required pattern=".*\S.*" maxLength={200} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button type="submit" className="text-sm text-brand underline" disabled={action.isPending}>Lưu</button>
          <button type="button" className="text-sm underline" onClick={() => setDraft(null)}>Hủy</button>
        </form>
      )}
      {action.isError && <p role="alert" className="w-full text-sm">⚠ {action.error.message}</p>}
    </div>
  )
}
