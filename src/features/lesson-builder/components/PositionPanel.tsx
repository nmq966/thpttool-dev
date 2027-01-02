import { AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignStartHorizontal, AlignStartVertical, ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpToLine, GripVertical, Lock } from 'lucide-react'
import { useState } from 'react'
import type { Block } from '../services/builder'
import { parseFrame } from '../utils/frame'

export type Place = 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom'
const wide = 'flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-line px-2 hover:bg-brand-soft disabled:opacity-40'
const PLACES = [
  ['left', 'Trái', AlignStartVertical], ['top', 'Trên', AlignStartHorizontal], ['centerX', 'Giữa ngang', AlignCenterVertical],
  ['centerY', 'Giữa dọc', AlignCenterHorizontal], ['right', 'Phải', AlignEndVertical], ['bottom', 'Dưới', AlignEndHorizontal],
] as const

/** Tab Vị trí: sắp xếp block đang chọn và danh sách lớp (trên cùng đứng đầu). */
export function PositionPanel({ blocks, selectedId, busy, label, onSelect, onOrder, onPlace }: {
  blocks: Block[]; selectedId?: string; busy: boolean; label: (block: Block) => string
  onSelect: (id: string) => void; onOrder: (ids: string[]) => void; onPlace: (place: Place) => void
}) {
  const [view, setView] = useState<'arrange' | 'layers'>('arrange')
  const [dragged, setDragged] = useState<string>()
  const ids = blocks.map((b) => b.id)
  const at = selectedId ? ids.indexOf(selectedId) : -1
  const move = (id: string, to: number) => {
    const next = ids.filter((x) => x !== id)
    next.splice(Math.max(0, Math.min(next.length, to)), 0, id)
    if (next.join() !== ids.join()) onOrder(next)
  }
  const order = [
    ['Lên trước', ArrowUp, at + 1, at === ids.length - 1], ['Ra sau', ArrowDown, at - 1, at === 0],
    ['Trên cùng', ArrowUpToLine, ids.length, at === ids.length - 1], ['Dưới cùng', ArrowDownToLine, 0, at === 0],
  ] as const
  const locked = at >= 0 && !!parseFrame(blocks[at].frame)?.locked

  return (
    <div className="space-y-4">
      <div className="flex gap-1">
        {([['arrange', 'Sắp xếp'], ['layers', 'Lớp']] as const).map(([v, name]) => (
          <button key={v} type="button" aria-pressed={view === v} className="min-h-9 flex-1 rounded-lg border border-line aria-pressed:bg-brand-soft aria-pressed:font-semibold" onClick={() => setView(v)}>{name}</button>
        ))}
      </div>
      {view === 'arrange' ? (at < 0 ? <p className="text-muted">Chọn một block để sắp xếp.</p> : (
        <>
          <div className="grid grid-cols-2 gap-2">
            {order.map(([name, Icon, to, off]) => <button key={name} type="button" className={wide} disabled={busy || off} onClick={() => move(ids[at], to)}><Icon size={16} />{name}</button>)}
          </div>
          <h3 className="text-muted">Căn theo slide</h3>
          <div className="grid grid-cols-2 gap-2">
            {PLACES.map(([place, name, Icon]) => <button key={place} type="button" className={wide} disabled={locked} onClick={() => onPlace(place)}><Icon size={16} />{name}</button>)}
          </div>
        </>
      )) : (
        <ul className="space-y-1">
          {[...blocks].reverse().map((b) => (
            <li key={b.id} draggable={!busy} onDragStart={() => setDragged(b.id)} onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); if (dragged) move(dragged, ids.indexOf(b.id)); setDragged(undefined) }}>
              <button type="button" aria-pressed={b.id === selectedId} onClick={() => onSelect(b.id)}
                className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-line px-2 text-left aria-pressed:border-brand aria-pressed:bg-brand-soft">
                <GripVertical size={14} className="shrink-0 text-muted" />
                <span className="min-w-0 flex-1 truncate">{label(b)}</span>
                {parseFrame(b.frame)?.locked && <Lock size={14} aria-label="Đã khóa" />}
              </button>
            </li>
          ))}
          {blocks.length === 0 && <li className="text-muted">Slide chưa có block.</li>}
        </ul>
      )}
    </div>
  )
}
