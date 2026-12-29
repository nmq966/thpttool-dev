import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'

const btn = 'grid size-8 place-items-center rounded hover:bg-brand-soft disabled:opacity-30'

export function Controls({ name, index, count, busy, onMove, onDelete }: {
  name: string; index: number; count: number; busy: boolean; onMove: (step: -1 | 1) => void; onDelete: () => void
}) {
  return (
    <span className="flex shrink-0">
      <button type="button" className={btn} aria-label={`Đưa ${name} lên`} disabled={busy || index === 0} onClick={() => onMove(-1)}><ArrowUp size={16} /></button>
      <button type="button" className={btn} aria-label={`Đưa ${name} xuống`} disabled={busy || index === count - 1} onClick={() => onMove(1)}><ArrowDown size={16} /></button>
      <button type="button" className={btn} aria-label={`Xóa ${name}`} disabled={busy} onClick={() => window.confirm(`Xóa ${name}?`) && onDelete()}><Trash2 size={16} /></button>
    </span>
  )
}
