import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { useLessonMutation } from '../hooks/useLessons'
import { createRow, type Table } from '../services/lessons'

export function AddForm({ table, toRow, label, children }: { table: Table; toRow: (d: FormData) => object; label: string; children: ReactNode }) {
  const add = useLessonMutation()
  return (
    <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => {
      e.preventDefault()
      const form = e.currentTarget
      add.mutate(() => createRow(table, toRow(new FormData(form))), { onSuccess: () => form.reset() })
    }}>
      {children}
      <Button type="submit" disabled={add.isPending}>{add.isPending ? 'Đang lưu…' : label}</Button>
      {add.isError && <p role="alert" className="w-full text-sm">⚠ {add.error.message}</p>}
    </form>
  )
}
