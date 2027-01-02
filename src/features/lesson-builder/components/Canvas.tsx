import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentProps, type PointerEvent, type ReactNode, type Ref } from 'react'
import { SlideRenderer } from '@/features/themes/components/SlideRenderer'
import { cn } from '@/lib/utils/cn'
import type { Block } from '../services/builder'
import { BASE_FONT, drag, parseFrame, type Frame, type Frames, type Handle } from '../utils/frame'

export interface CanvasHandle { measure: () => Record<string, Frame> }
interface Gesture { id: string; handle: Handle; x: number; y: number; frames: Record<string, Frame>; width: number; height: number; moved: boolean; again: boolean }

const HANDLES: Record<Handle, string> = {
  move: '', e: 'top-1/2 -right-1.5 h-6 w-3 -translate-y-1/2 cursor-ew-resize', w: 'top-1/2 -left-1.5 h-6 w-3 -translate-y-1/2 cursor-ew-resize',
  nw: '-top-2 -left-2 size-4 cursor-nwse-resize', ne: '-top-2 -right-2 size-4 cursor-nesw-resize',
  sw: '-bottom-2 -left-2 size-4 cursor-nesw-resize', se: '-right-2 -bottom-2 size-4 cursor-nwse-resize',
}
const isMedia = (b?: Block) => b?.type === 'image' || b?.type === 'video'

/** Slide đang soạn: kéo để di chuyển, kéo nút để đổi cỡ, tự hít vào đường căn (giữ Alt để tắt). */
export function Canvas({ ref, className, onCommit, onActivate, onClear, onNormalize, ready, menu, ...slide }: Omit<ComponentProps<typeof SlideRenderer>, 'ref'> & { ref?: Ref<CanvasHandle>; onCommit: (frames: Frames) => void; onActivate: (id: string) => void; onClear: () => void; onNormalize: (frames: Frames) => void; ready: boolean; menu?: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const gesture = useRef<Gesture>(undefined)
  const [draft, setDraft] = useState<Record<string, Frame>>()
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({})
  const [box, setBox] = useState<{ selected?: Frame; stage?: { left: number; top: number; width: number; height: number } }>({})

  const stage = () => root.current!.querySelector<HTMLElement>('[data-stage]')!
  const element = (id: string) => root.current!.querySelector<HTMLElement>(`[data-block="${id}"]`)

  /** Đọc vị trí đang hiển thị; block đã có frame giữ nguyên số đã lưu */
  const measure = () => {
    const el = stage()
    const rect = el.getBoundingClientRect()
    const fontSize = (parseFloat(el.style.fontSize) * 100) / (el.clientWidth * slide.theme.typography.scale)
    return Object.fromEntries(slide.blocks.flatMap((b) => {
      const node = element(b.id)
      if (!node) return []
      const r = node.getBoundingClientRect()
      const saved = parseFrame(b.frame)
      const height = (r.height * 100) / el.clientHeight
      const frame = saved ? { ...saved, h: isMedia(b) ? saved.h : height } : parseFrame({
        x: ((r.left - rect.left - el.clientLeft) * 100) / el.clientWidth,
        y: ((r.top - rect.top - el.clientTop + el.scrollTop) * 100) / el.clientHeight,
        w: (r.width * 100) / el.clientWidth, h: height, fs: fontSize || BASE_FONT,
      })!
      return [[b.id, frame]]
    })) as Record<string, Frame>
  }
  useImperativeHandle(ref, () => ({ measure }))

  // Slide cũ: đo đúng vị trí đang hiển thị rồi lưu, nên chuyển sang tự do mà không xê dịch
  const missing = slide.blocks.filter((b) => !parseFrame(b.frame)).map((b) => b.id).join()
  const tried = useRef(new Set<string>())
  useEffect(() => {
    if (!ready || !missing) return
    let cancelled = false
    void document.fonts.ready.then(() => requestAnimationFrame(() => {
      // Mỗi block chỉ thử một lần, tránh lặp mãi khi ghi lỗi
      const ids = missing.split(',').filter((id) => !tried.current.has(id))
      if (cancelled || !ids.length) return
      const all = measure()
      ids.forEach((id) => tried.current.add(id))
      onNormalize(Object.fromEntries(ids.flatMap((id) => (all[id] ? [[id, all[id]]] : []))))
    }))
    return () => { cancelled = true }
  }, [ready, missing]) // eslint-disable-line react-hooks/exhaustive-deps

  // Khung chọn và đường căn nằm ngoài SlideRenderer nên phải đo lại sau mỗi lần vẽ
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const el = stage()
    const base = root.current!.getBoundingClientRect()
    const area = el.getBoundingClientRect()
    const node = slide.selectedId ? element(slide.selectedId) : null
    const r = node?.getBoundingClientRect()
    const next = {
      stage: { left: area.left - base.left + el.clientLeft, top: area.top - base.top + el.clientTop, width: el.clientWidth, height: el.clientHeight },
      selected: r && { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height },
    }
    // Chỉ cập nhật khi số đo đổi nên không lặp vô hạn
    setBox((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next))
  })
  // Giữ bản nháp tới khi vị trí mới về đến props, tránh block nháy về chỗ cũ
  const saved = JSON.stringify(slide.blocks.map((b) => b.frame))
  useLayoutEffect(() => { setDraft(undefined) }, [saved])
  const [, resized] = useState(0)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => resized((n) => n + 1))
    observer.observe(root.current!)
    return () => observer.disconnect()
  }, [])

  const down = (e: PointerEvent) => {
    const target = e.target as HTMLElement
    if (target.closest('textarea')) return
    const handle = target.dataset.handle as Handle | undefined
    const id = handle ? slide.selectedId : target.closest<HTMLElement>('[data-block]')?.dataset.block
    if (e.button !== 0) return
    e.preventDefault()
    // preventDefault giữ nguyên focus cũ, phải tự bỏ để phím tắt và việc lưu chữ hoạt động
    ;(document.activeElement as HTMLElement | null)?.blur()
    if (!id) return onClear()
    const el = stage()
    gesture.current = { id, handle: handle ?? 'move', x: e.clientX, y: e.clientY, frames: measure(), width: el.clientWidth, height: el.clientHeight, moved: false, again: !handle && id === slide.selectedId }
    root.current!.setPointerCapture(e.pointerId)
    slide.onSelect?.(id)
  }
  const moving = (e: PointerEvent) => {
    const g = gesture.current
    if (!g || g.frames[g.id]?.locked) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (!g.moved && Math.hypot(dx, dy) < 4) return
    g.moved = true
    const b = slide.blocks.find((x) => x.id === g.id)
    const { [g.id]: start, ...others } = g.frames
    const result = drag(start, g.handle, (dx * 100) / g.width, (dy * 100) / g.height, Object.values(others),
      { snap: !e.altKey, scale: g.handle.length === 2 && !isMedia(b) })
    setDraft({ ...g.frames, [g.id]: result.frame })
    setGuides(result.guides)
  }
  const up = () => {
    const g = gesture.current
    if (g?.moved && draft) onCommit(draft)
    else {
      setDraft(undefined)
      // Bấm lần nữa vào block đang chọn thì vào sửa
      if (g && !g.moved && g.again) onActivate(g.id)
    }
    gesture.current = undefined
    setGuides({})
  }
  const cancel = () => { gesture.current = undefined; setDraft(undefined); setGuides({}) }

  const selected = slide.blocks.find((b) => b.id === slide.selectedId)
  const locked = !!selected && !!parseFrame(selected.frame)?.locked
  const handles: Handle[] = !selected || locked ? [] : isMedia(selected) ? ['nw', 'ne', 'sw', 'se'] : ['w', 'e', 'nw', 'ne', 'sw', 'se']
  const area = box.stage

  return (
    <div ref={root} className={cn('relative touch-none select-none', className)} onPointerDown={down} onPointerMove={moving} onPointerUp={up} onPointerCancel={cancel}>
      {/* Giữ con trỏ ở khung ngoài nên lần bấm được chọn ngay trong pointerdown */}
      <SlideRenderer {...slide} className="w-full overflow-hidden rounded-xl shadow-lg"
        blocks={draft ? slide.blocks.map((b) => ({ ...b, frame: draft[b.id] ?? b.frame })) : slide.blocks} />
      {area && guides.x !== undefined && <div className="pointer-events-none absolute w-px bg-pink-500" style={{ left: area.left + (area.width * guides.x) / 100, top: area.top, height: area.height }} />}
      {area && guides.y !== undefined && <div className="pointer-events-none absolute h-px bg-pink-500" style={{ top: area.top + (area.height * guides.y) / 100, left: area.left, width: area.width }} />}
      {box.selected && (
        <div className="pointer-events-none absolute" style={{ left: box.selected.x, top: box.selected.y, width: box.selected.w, height: box.selected.h }}>
          {handles.map((h) => <span key={h} data-handle={h} className={cn('pointer-events-auto absolute rounded-full border-2 border-brand bg-surface', HANDLES[h])} />)}
        </div>
      )}
      {/* Thanh thao tác nhanh: nằm trên block, sát mép trên thì chuyển xuống dưới */}
      {box.selected && menu && !draft && !slide.edit && (
        <div className="absolute z-10 -translate-x-1/2" style={{ left: box.selected.x + box.selected.w / 2, top: box.selected.y > 52 ? box.selected.y - 50 : box.selected.y + box.selected.h + 14 }}
          onPointerDown={(e) => e.stopPropagation()}>{menu}</div>
      )}
    </div>
  )
}
