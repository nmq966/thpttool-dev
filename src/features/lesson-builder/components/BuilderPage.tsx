import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlignCenterHorizontal, AlignCenterVertical, ArrowDown, ArrowLeft, ArrowUp, Code, Gamepad2, Image, Music, Palette, Redo2, Trash2, Type, Undo2, Video } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useBlocker, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ActivityBlockEditor } from '@/features/activities/components/ActivityBlockEditor'
import { ThemePanel } from '@/features/themes/components/ThemePanel'
import { useThemes } from '@/features/themes/useThemes'
import { liveLevel } from '@/features/themes/utils/live'
import { stable } from '@/features/themes/utils/overrides'
import { resolveTheme } from '@/features/themes/utils/theme'
import { cn } from '@/lib/utils/cn'
import { getLesson, insertRow, LAYOUTS, move, nextPosition, removeRow, updateRow, writeStyle, type Block, type LessonTree, type Section } from '../services/builder'
import { parseFrame, type Frames } from '../utils/frame'
import { History } from '../utils/history'
import { useSavers } from '../utils/useSavers'
import { BlockEditor } from './BlockEditor'
import { Canvas, type CanvasHandle } from './Canvas'
import { Filmstrip } from './Filmstrip'
import { MediaBlockEditor } from './MediaBlockEditor'
import { StyleBar } from './StyleBar'

const TOOLS = { text: ['Chữ', Type], code: ['Code', Code], image: ['Ảnh', Image], video: ['Video', Video], audio: ['Âm thanh', Music], activity: ['Hoạt động', Gamepad2] } as const
const isText = (type: string) => type === 'text' || type === 'code'
const tool = 'flex w-full flex-col items-center gap-1 rounded-lg p-2 text-xs hover:bg-brand-soft disabled:opacity-40'
const icon = 'grid size-9 place-items-center rounded-lg border border-line disabled:opacity-40'

export function BuilderRoute() {
  const { lessonId } = useParams()
  return <BuilderPage key={lessonId} id={lessonId!} />
}

function swap<T extends { position: number }>(list: T[], at: number, step: -1 | 1) {
  ;[list[at], list[at + step]] = [list[at + step], list[at]]
  list.forEach((item, position) => { item.position = position })
}

function BuilderPage({ id }: { id: string }) {
  const client = useQueryClient()
  const key = ['lesson-builder', id]
  const lesson = useQuery({ queryKey: key, queryFn: () => getLesson(id), gcTime: 0, refetchOnWindowFocus: 'always' })
  const action = useMutation({ mutationFn: (run: () => Promise<unknown>) => run(), onSettled: () => client.invalidateQueries({ queryKey: key }) })
  // Ghi vị trí lần lượt, chỉ tải lại khi hết hàng đợi để block không nhảy về chỗ cũ
  const frameKey = ['frames', id]
  const frames = useMutation({
    mutationKey: frameKey, scope: { id: `frames:${id}` },
    mutationFn: (next: Frames) => Promise.all(Object.entries(next).map(([blockKey, frame]) => updateRow('lesson_blocks', blockKey, { frame }))),
    onSettled: () => client.isMutating({ mutationKey: frameKey }) === 1 ? client.invalidateQueries({ queryKey: key }) : undefined,
  })
  const framesPending = useIsMutating({ mutationKey: frameKey }) > 0
  const [history] = useState(() => new History())
  const canvas = useRef<CanvasHandle>(null)
  const shortcuts = useRef<(e: KeyboardEvent) => void>(undefined)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => shortcuts.current?.(e)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const themes = useThemes()
  const store = useSavers()
  const [slideId, setSlideId] = useState<string>()
  const [blockId, setBlockId] = useState<string>()
  const [showTheme, setShowTheme] = useState(false)
  const [overflow, setOverflow] = useState(false)

  const states = store.all().map((s) => s.status)
  const dirty = framesPending || states.some((s) => s !== 'saved')
  const label = states.includes('conflict') ? 'Lỗi lưu: xung đột' : states.includes('error') || frames.isError ? 'Lỗi lưu' : dirty ? 'Đang lưu…' : 'Đã lưu'

  const blocker = useBlocker(dirty)
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    void store.flush().then(() => {
      if (store.all().every((s) => s.status === 'saved') || window.confirm('Còn nội dung chưa lưu được. Vẫn rời trang?')) blocker.proceed()
      else blocker.reset()
    })
  }, [blocker, store])
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  const select = useCallback((next: string) => { setBlockId(next); setShowTheme(false) }, [])

  if (!lesson.data) return (
    <main className="p-8">{lesson.isError ? <Card role="alert"><p className="mb-3">⚠ Không tải được bài: {lesson.error.message}</p><Button onClick={() => void lesson.refetch()}>Thử lại</Button></Card>
      : <p className="text-muted">Đang tải…</p>}</main>
  )

  const data = lesson.data
  const sections = data.lesson_sections
  const slides = sections.flatMap((s) => s.lesson_slides)
  const slide = slides.find((s) => s.id === slideId) ?? slides[0]
  const section = sections.find((s) => s.lesson_slides.some((sl) => sl.id === slide?.id))
  const block = slide?.lesson_blocks.find((b) => b.id === blockId)
  const levels = slide && section ? [liveLevel(store, 'lessons', id, data), liveLevel(store, 'lesson_sections', section.id, section), liveLevel(store, 'lesson_slides', slide.id, slide)] : []
  const rows = [data, section, slide]
  levels.forEach((l, i) => { const row = rows[i]!; queueMicrotask(() => l.saver.sync({ text: stable(row.theme_overrides), version: row.updated_at })) })
  const styleSaver = (b: Block) => {
    const snapshot = { text: stable(b.style ?? {}), version: b.updated_at }
    const saver = store.custom(`style:${b.id}`, snapshot, (text, base) => writeStyle(b.id, text, base))
    queueMicrotask(() => saver.sync(snapshot))
    return saver
  }
  const busy = action.isPending
  const run = action.mutate
  const refresh = () => client.invalidateQueries({ queryKey: key })
  const theme = resolveTheme(levels, themes.data ?? [])
  const drop = (blocks: Block[]) => blocks.forEach((b) => { store.drop(b.id); store.drop(`style:${b.id}`) })

  const addBlock = (type: keyof typeof TOOLS) => run(async () =>
    select(await insertRow('lesson_blocks', { slide_id: slide!.id, type, content: isText(type) ? { text: '' } : {}, position: nextPosition(slide!.lesson_blocks) })))
  /** Hiện thay đổi ngay, lưu ngầm; lỗi thì trả lại như cũ */
  const optimistic = (change: (tree: LessonTree) => void, task: () => Promise<unknown>) => {
    void client.cancelQueries({ queryKey: key })
    const before = client.getQueryData<LessonTree>(key)!
    const next = structuredClone(before)
    change(next)
    client.setQueryData(key, next)
    run(task, { onError: () => client.setQueryData(key, before) })
  }
  const slideIn = (tree: LessonTree) => tree.lesson_sections.flatMap((s) => s.lesson_slides).find((s) => s.id === slide!.id)!
  const moveBlock = (at: number, step: -1 | 1) => optimistic((tree) => swap(slideIn(tree).lesson_blocks, at, step), () => move('lesson_blocks', slide!.lesson_blocks, at, step))
  const moveSlide = (moved: string, target: Section, at: number) => {
    const ids = target.lesson_slides.map((s) => s.id)
    const from = ids.indexOf(moved)
    if (from >= 0) ids.splice(from, 1)
    ids.splice(at, 0, moved)
    optimistic((tree) => {
      const all = tree.lesson_sections.flatMap((s) => s.lesson_slides)
      tree.lesson_sections.forEach((s) => { s.lesson_slides = s.lesson_slides.filter((sl) => sl.id !== moved) })
      tree.lesson_sections.find((s) => s.id === target.id)!.lesson_slides = ids.map((slideKey, position) => ({ ...all.find((sl) => sl.id === slideKey)!, position }))
    }, () => Promise.all(ids.map((slideKey, position) => updateRow('lesson_slides', slideKey, { section_id: target.id, position }))))
  }
  const index = block ? slide!.lesson_blocks.indexOf(block) : -1

  const blocksOf = () => client.getQueryData<LessonTree>(key)!.lesson_sections.flatMap((s) => s.lesson_slides).flatMap((s) => s.lesson_blocks)
  const writeFrames = (next: Frames) => {
    const resolved = Object.fromEntries(Object.entries(next).map(([k, v]) => [history.resolve(k), v]))
    void client.cancelQueries({ queryKey: key })
    const tree = structuredClone(client.getQueryData<LessonTree>(key)!)
    tree.lesson_sections.forEach((s) => s.lesson_slides.forEach((sl) => sl.lesson_blocks.forEach((b) => { if (b.id in resolved) b.frame = resolved[b.id] })))
    client.setQueryData(key, tree)
    frames.mutate(resolved)
  }
  /** Lưu vị trí mới và ghi lại để hoàn tác */
  const commit = (next: Frames, group?: string) => {
    const old = new Map(blocksOf().map((b) => [b.id, parseFrame(b.frame)]))
    const after = Object.fromEntries(Object.entries(next).filter(([k, v]) => stable(old.get(k) ?? null) !== stable(v)))
    if (Object.keys(after).length === 0) return
    const before = Object.fromEntries(Object.keys(after).map((k) => [k, old.get(k) ?? null]))
    const at = slide!.id
    history.push({ group, undo: () => { setSlideId(at); writeFrames(before) }, redo: () => { setSlideId(at); writeFrames(after) } })
    writeFrames(after)
  }
  const free = !!slide?.lesson_blocks.some((b) => parseFrame(b.frame))
  const center = (axis: 'x' | 'y') => {
    const all = canvas.current!.measure()
    const f = all[block!.id]
    commit({ ...all, [block!.id]: axis === 'x' ? { ...f, x: (100 - f.w) / 2 } : { ...f, y: Math.max(0, (100 - f.h) / 2) } })
  }
  const removeBlock = (target: Block) => {
    const at = slide!.id
    const row = {
      slide_id: at, type: target.type, position: target.position, asset_id: target.asset_id, frame: parseFrame(target.frame),
      content: isText(target.type) ? { text: store.get(target).text } : target.content,
      style: isText(target.type) ? JSON.parse(styleSaver(target).text) : target.style,
    }
    const remove = (blockKey: string) => run(async () => { await removeRow('lesson_blocks', blockKey); drop([{ ...target, id: blockKey }]) })
    let current = history.resolve(target.id)
    history.push({
      undo: () => run(async () => {
        const restored = await insertRow('lesson_blocks', row)
        history.rename(current, restored)
        current = restored
        setSlideId(at)
        setBlockId(restored)
      }),
      redo: () => remove(current),
    })
    remove(current)
    setBlockId(undefined)
  }
  shortcuts.current = (e) => {
    if ((e.target as HTMLElement).closest('input, textarea, select')) return
    const command = e.ctrlKey || e.metaKey
    const letter = e.key.toLowerCase()
    if (command && (letter === 'z' || letter === 'y')) {
      e.preventDefault()
      if (busy) return
      if (letter === 'y' || e.shiftKey) history.redo()
      else history.undo()
      return
    }
    if (command || !block) return
    if (e.key === 'Escape') return setBlockId(undefined)
    if ((e.key === 'Delete' || e.key === 'Backspace') && !busy) { e.preventDefault(); return removeBlock(block) }
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!move) return
    e.preventDefault()
    const all = canvas.current!.measure()
    const f = all[block.id]
    const size = e.shiftKey ? 5 : 0.5
    const limit = (v: number, span: number) => Math.min(Math.max(0, 100 - span), Math.max(0, v))
    commit({ ...all, [block.id]: { ...f, x: limit(f.x + move[0] * size, f.w), y: limit(f.y + move[1] * size, f.h) } }, `nudge:${block.id}`)
  }

  return (
    <main className="flex h-dvh flex-col">
      <header className="flex flex-wrap items-center gap-3 border-b border-line bg-surface px-3 py-2">
        <Link to="/lessons" aria-label="Về danh sách bài giảng" className={icon}><ArrowLeft size={18} /></Link>
        <h1 className="mr-auto truncate font-semibold">Bài {data.number}. {data.title}</h1>
        <button type="button" className={icon} aria-label="Hoàn tác" title="Hoàn tác (Ctrl+Z)" disabled={busy || !history.canUndo} onClick={() => history.undo()}><Undo2 size={16} /></button>
        <button type="button" className={icon} aria-label="Làm lại" title="Làm lại (Ctrl+Y)" disabled={busy || !history.canRedo} onClick={() => history.redo()}><Redo2 size={16} /></button>
        <span role="status" className="text-sm text-muted">{label}</span>
        <button type="button" className="text-sm underline disabled:opacity-40" disabled={!dirty} onClick={() => void store.flush()}>Lưu ngay</button>
        <Link to="preview" relative="path" className="text-sm underline">Xem trước</Link>
        <Link to={`/present/${id}?slide=${slide?.id ?? ''}`} className="rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-surface">Trình chiếu</Link>
      </header>

      <div className="flex min-h-0 flex-1">
        <nav aria-label="Thêm vào slide" className="w-20 shrink-0 space-y-1 overflow-auto border-r border-line bg-surface p-1">
          {(Object.keys(TOOLS) as (keyof typeof TOOLS)[]).map((type) => {
            const [name, Icon] = TOOLS[type]
            return <button key={type} type="button" className={tool} disabled={busy || !slide} onClick={() => addBlock(type)}><Icon size={22} />{name}</button>
          })}
          <button type="button" className={cn(tool, showTheme && 'bg-brand-soft')} aria-pressed={showTheme} disabled={!slide} onClick={() => setShowTheme((v) => !v)}><Palette size={22} />Giao diện</button>
        </nav>

        {slide && section && (showTheme || block) && (
          <aside className="w-80 shrink-0 space-y-3 overflow-auto border-r border-line bg-surface p-3">
            {showTheme ? (themes.data ? <ThemePanel lessonId={id} lesson={data} section={section} slide={slide} themes={themes.data} store={store} busy={busy} run={run} />
              : <p className="text-sm">{themes.isError ? `⚠ Không tải được theme: ${themes.error.message}` : 'Đang tải…'}</p>)
              : block && (isText(block.type) ? <BlockEditor key={block.id} block={block} store={store} />
                : block.type === 'activity' ? <ActivityBlockEditor key={block.id} block={block} onSaved={refresh} />
                : <MediaBlockEditor key={block.id} block={block} onSaved={refresh} />)}
          </aside>
        )}

        <section aria-label="Slide đang soạn" className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-h-14 flex-wrap items-center gap-3 border-b border-line px-3 py-2 text-sm">
            {block ? (
              <>
                <strong>{TOOLS[block.type][0]}</strong>
                {isText(block.type) && <div className="[&>div]:mb-0"><StyleBar key={block.id} saver={styleSaver(block)} fallbackColor={theme.colors.text} /></div>}
                <button type="button" className={icon} aria-label={free ? 'Đưa ra sau' : 'Đưa block lên'} title={free ? 'Đưa ra sau' : 'Đưa lên'} disabled={busy || index === 0} onClick={() => moveBlock(index, -1)}><ArrowUp size={16} /></button>
                <button type="button" className={icon} aria-label={free ? 'Đưa lên trước' : 'Đưa block xuống'} title={free ? 'Đưa lên trước' : 'Đưa xuống'} disabled={busy || index === slide.lesson_blocks.length - 1} onClick={() => moveBlock(index, 1)}><ArrowDown size={16} /></button>
                <button type="button" className={icon} aria-label="Căn giữa theo chiều ngang" title="Căn giữa ngang" onClick={() => center('x')}><AlignCenterVertical size={16} /></button>
                <button type="button" className={icon} aria-label="Căn giữa theo chiều dọc" title="Căn giữa dọc" onClick={() => center('y')}><AlignCenterHorizontal size={16} /></button>
                <button type="button" className={icon} aria-label="Xóa block" title="Xóa (Delete)" disabled={busy} onClick={() => removeBlock(block)}><Trash2 size={16} /></button>
              </>
            ) : slide && (
              <>
                {free ? (
                  <button type="button" className="underline" onClick={() => commit(Object.fromEntries(slide.lesson_blocks.map((b) => [b.id, null])))}>Về bố cục tự động</button>
                ) : (
                  <label>Bố cục <select className="min-h-9 rounded-lg border border-line bg-bg px-2" value={slide.layout} disabled={busy}
                    onChange={(e) => { const layout = e.target.value; optimistic((tree) => { slideIn(tree).layout = layout }, () => updateRow('lesson_slides', slide.id, { layout })) }}>
                    {Object.entries(LAYOUTS).map(([v, l]) => <option key={v} value={v}>{l.label}</option>)}
                  </select></label>
                )}
                <button type="button" className="underline disabled:opacity-40" disabled={busy} onClick={() => window.confirm('Xóa slide này?') && run(async () => { await removeRow('lesson_slides', slide.id); history.clear(); drop(slide.lesson_blocks) })}>Xóa slide</button>
                <span className="text-muted">Bấm để sửa, kéo để di chuyển.</span>
              </>
            )}
          </div>
          {(action.error ?? frames.error) && <p role="alert" className="px-3 py-1 text-sm">⚠ {(action.error ?? frames.error)!.message}</p>}
          {overflow && <p role="alert" className="px-3 py-1 text-sm">⚠ Nội dung dài quá khung slide. Nên tách sang slide mới.</p>}
          {/* Bấm vùng trống ngoài slide để bỏ chọn */}
          <div className="grid min-h-0 flex-1 place-items-center overflow-auto p-4 [container-type:size]" onClick={(e) => e.target === e.currentTarget && setBlockId(undefined)}>
            {slide && section ? (
              <Canvas key={slide.id} ref={canvas} onCommit={commit} className="w-[min(100cqw,calc(100cqh*16/9))]" layout={slide.layout} theme={theme} onOverflow={setOverflow}
                selectedId={block?.id} onSelect={select}
                blocks={slide.lesson_blocks.map((b) => (isText(b.type) ? { ...b, content: { text: store.get(b).text }, style: JSON.parse(styleSaver(b).text) } : b))} />
            ) : <p className="text-muted">Thêm section rồi thêm slide ở dải bên dưới.</p>}
          </div>
        </section>
      </div>

      <Filmstrip lesson={data} themes={themes.data ?? []} currentId={slide?.id} busy={busy} onSelect={(next) => { setSlideId(next); setBlockId(undefined) }} onDrop={moveSlide}
        onAddSlide={(target) => run(async () => { setSlideId(await insertRow('lesson_slides', { section_id: target.id, position: nextPosition(target.lesson_slides) })); setBlockId(undefined) })}
        onAddSection={() => run(() => insertRow('lesson_sections', { lesson_id: id, title: 'Phần mới', position: nextPosition(sections) }))}
        onRename={(target, title) => run(() => updateRow('lesson_sections', target.id, { title }))}
        onMoveSection={(at, step) => optimistic((tree) => swap(tree.lesson_sections, at, step), () => move('lesson_sections', sections, at, step))}
        onRemoveSection={(target) => run(async () => { await removeRow('lesson_sections', target.id); history.clear(); drop(target.lesson_slides.flatMap((s) => s.lesson_blocks)) })} />
    </main>
  )
}
