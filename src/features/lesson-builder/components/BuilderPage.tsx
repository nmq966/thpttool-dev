import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Code, Copy, Gamepad2, Image, Layers, Lock, LockOpen, Move, Music, Palette, PanelRightClose, Redo2, Sparkles, Trash2, Type, Undo2, Video, X } from 'lucide-react'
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
import { getLesson, insertRow, move, nextPosition, removeRow, updateRow, writeStyle, type Block, type LessonTree, type Section } from '../services/builder'
import { BASE_FONT, parseFrame, type Frames } from '../utils/frame'
import { History, type BlockRow, type Step } from '../utils/history'
import { arrange, newFrame, TEMPLATES, type TemplateId } from '../utils/templates'
import { useSavers } from '../utils/useSavers'
import { Canvas, type CanvasHandle } from './Canvas'
import { Filmstrip } from './Filmstrip'
import { MediaBlockEditor } from './MediaBlockEditor'
import { PositionPanel, type Place } from './PositionPanel'
import { BoxEffects, TextTools } from './StyleBar'

const TOOLS = { text: ['Chữ', Type], code: ['Code', Code], image: ['Ảnh', Image], video: ['Video', Video], audio: ['Âm thanh', Music], activity: ['Hoạt động', Gamepad2] } as const
const isText = (type: string) => type === 'text' || type === 'code'
const tool = 'flex w-full flex-col items-center gap-1 rounded-lg p-2 text-xs hover:bg-brand-soft disabled:opacity-40'
const icon = 'grid size-9 place-items-center rounded-lg border border-line disabled:opacity-40'
const wide = 'flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-line px-2 hover:bg-brand-soft disabled:opacity-40'
const PANEL_TABS = [['position', 'Vị trí', Move], ['effects', 'Hiệu ứng', Sparkles], ['slide', 'Slide', Palette], ['section', 'Section', Layers]] as const
const bar = 'flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-line px-3 text-sm hover:bg-brand-soft disabled:opacity-40'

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
  const [history] = useState(() => new History(`thpt-history:${id}`))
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
  const [themeOpen, setThemeOpen] = useState(() => { try { return localStorage.getItem('thpt-theme-panel') !== 'closed' } catch { return true } })
  const showPanel = (open: boolean) => {
    try { localStorage.setItem('thpt-theme-panel', open ? 'open' : 'closed') } catch { /* chỉ là tùy chọn giao diện */ }
    setThemeOpen(open)
  }
  const [editing, setEditing] = useState<{ id: string; before: string }>()
  const [panelId, setPanelId] = useState<string>()
  const [tab, setTab] = useState<(typeof PANEL_TABS)[number][0]>('slide')
  const [zoom, setZoom] = useState(100)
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
  const select = useCallback((next: string) => { setBlockId(next); setPanelId((open) => (open === next ? open : undefined)) }, [])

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

  /** Hiện thay đổi ngay, lưu ngầm; lỗi thì trả lại như cũ */
  const optimistic = (change: (tree: LessonTree) => void, task: () => Promise<unknown>) => {
    void client.cancelQueries({ queryKey: key })
    const before = client.getQueryData<LessonTree>(key)!
    const next = structuredClone(before)
    change(next)
    client.setQueryData(key, next)
    run(task, { onError: () => client.setQueryData(key, before) })
  }
  const setLayout = (slideKey: string, layout: string) => {
    setSlideId(slideKey)
    optimistic((tree) => { tree.lesson_sections.flatMap((x) => x.lesson_slides).find((x) => x.id === slideKey)!.layout = layout }, () => updateRow('lesson_slides', slideKey, { layout }))
  }
  const setOrder = (slideKey: string, ids: string[]) => {
    const next = ids.map((x) => history.resolve(x))
    setSlideId(slideKey)
    optimistic((tree) => {
      const target = tree.lesson_sections.flatMap((x) => x.lesson_slides).find((x) => x.id === slideKey)!
      target.lesson_blocks.sort((a, b) => next.indexOf(a.id) - next.indexOf(b.id))
      target.lesson_blocks.forEach((b, position) => { b.position = position })
    }, () => Promise.all(next.map((blockKey, position) => updateRow('lesson_blocks', blockKey, { position }))))
  }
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
    history.push({ kind: 'frames', group, slide: slide!.id, before, after })
    writeFrames(after)
  }
  // Đang chuyển slide cũ thì chưa cho thêm block
  const unplaced = !!slide?.lesson_blocks.some((b) => !parseFrame(b.frame))
  const frameOf = (type: string) => newFrame(type, Object.values(canvas.current!.measure()))
  const applyTemplate = (template: TemplateId) => {
    const all = canvas.current!.measure()
    const after = arrange(template, slide!.lesson_blocks.flatMap((b) => (all[b.id] && !all[b.id].locked ? [{ id: b.id, type: b.type, frame: all[b.id] }] : [])))
    const before = Object.fromEntries(slide!.lesson_blocks.map((b) => [b.id, parseFrame(b.frame)]))
    const layout: [string, string] = [slide!.layout, TEMPLATES[template].layout]
    history.push({ kind: 'frames', slide: slide!.id, before, after, layout })
    setLayout(slide!.id, layout[1])
    writeFrames(after)
  }
  const locked = !!parseFrame(block?.frame)?.locked
  /** Đổi một thuộc tính vị trí của block đang chọn */
  const patchFrame = (patch: (f: ReturnType<CanvasHandle['measure']>[string]) => object, group?: string) => {
    const all = canvas.current!.measure()
    const f = all[block!.id]
    commit({ ...all, [block!.id]: { ...f, ...patch(f) } }, group)
  }
  const place = (where: Place) => patchFrame((f) => ({
    left: { x: 0 }, centerX: { x: (100 - f.w) / 2 }, right: { x: 100 - f.w },
    top: { y: 0 }, centerY: { y: Math.max(0, (100 - f.h) / 2) }, bottom: { y: Math.max(0, 100 - f.h) },
  })[where])
  const toggleLock = () => patchFrame((f) => ({ locked: f.locked ? undefined : true }))
  const snapshot = (b: Block, slideKey: string): BlockRow => ({
    slide_id: slideKey, type: b.type, position: b.position, asset_id: b.asset_id, frame: parseFrame(b.frame),
    content: isText(b.type) ? { text: store.get(b).text } : b.content,
    style: JSON.parse(styleSaver(b).text),
  })
  const remove = (blockKey: string) => run(async () => {
    await removeRow('lesson_blocks', blockKey)
    store.drop(blockKey)
    store.drop(`style:${blockKey}`)
  })
  /** Thêm block và ghi lại để hoàn tác */
  const create = (row: BlockRow, after?: (newId: string) => void) => run(async () => {
    const newId = await insertRow('lesson_blocks', row)
    history.push({ kind: 'add', id: newId, row })
    select(newId)
    after?.(newId)
  })
  const addBlock = (type: keyof typeof TOOLS) => create(
    { slide_id: slide!.id, type, content: isText(type) ? { text: '' } : {}, position: nextPosition(slide!.lesson_blocks), frame: frameOf(type) },
    (newId) => { if (isText(type)) setEditing({ id: newId, before: '' }); else setPanelId(newId) })
  const duplicate = (target: Block) => {
    const row = snapshot(target, slide!.id)
    const f = parseFrame(row.frame)
    create({ ...row, position: nextPosition(slide!.lesson_blocks), frame: f && { ...f, locked: undefined, x: Math.min(100 - f.w, f.x + 3), y: Math.min(95, f.y + 3) } })
  }
  const removeBlock = (target: Block) => {
    history.push({ kind: 'remove', id: target.id, row: snapshot(target, slide!.id) })
    remove(target.id)
    setBlockId(undefined)
  }
  /** Saver của block theo id hiện tại (block khôi phục có id mới) */
  const blockNow = (blockKey: string) => blocksOf().find((b) => b.id === history.resolve(blockKey))
  const recordText = (blockKey: string, before: string, after: string) => {
    if (before !== after) history.push({ kind: 'text', slide: slide!.id, block: blockKey, before, after })
  }
  const recordStyle = (blockKey: string, before: string, after: string) =>
    history.push({ kind: 'style', group: `style:${blockKey}`, slide: slide!.id, block: blockKey, before, after })
  /** Thực hiện một bước hoàn tác hoặc làm lại */
  const apply = (step: Step | undefined, back: boolean) => {
    if (!step) return
    if ('row' in step) {
      const current = history.resolve(step.id)
      setSlideId(step.row.slide_id)
      if ((step.kind === 'remove') === back) return run(async () => {
        const restored = await insertRow('lesson_blocks', step.row)
        history.rename(current, restored)
        setBlockId(restored)
      })
      // Giữ nội dung mới nhất để làm lại được đúng như trước khi bỏ
      const existing = blockNow(step.id)
      if (existing) { step.row = snapshot(existing, step.row.slide_id); history.save() }
      setBlockId(undefined)
      return remove(current)
    }
    setSlideId(step.slide)
    if (step.kind === 'frames') {
      if (step.layout) setLayout(step.slide, step.layout[back ? 0 : 1])
      return writeFrames(back ? step.before : step.after)
    }
    if (step.kind === 'order') return setOrder(step.slide, back ? step.before : step.after)
    const value = back ? step.before : step.after
    if (step.kind === 'layout') return setLayout(step.slide, value as string)
    const target = blockNow(step.block)
    if (target) (step.kind === 'text' ? store.get(target) : styleSaver(target)).change(value)
  }
  const undo = () => apply(history.undo(), true)
  const redo = () => apply(history.redo(), false)
  /** Vào sửa: chữ, code gõ ngay trên slide; block khác mở bảng nổi */
  const activate = (blockKey: string) => {
    const target = blocksOf().find((b) => b.id === blockKey)
    if (!target) return setEditing({ id: blockKey, before: '' })
    if (parseFrame(target.frame)?.locked) return
    if (isText(target.type)) setEditing({ id: blockKey, before: store.get(target).text })
    else setPanelId(blockKey)
  }
  const doneEditing = () => {
    const target = editing && blocksOf().find((b) => b.id === editing.id)
    if (target) recordText(target.id, editing.before, store.get(target).text)
    setEditing(undefined)
  }
  if (block && isText(block.type)) {
    const saver = store.get(block)
    queueMicrotask(() => saver.sync({ text: block.content.text ?? '', version: block.updated_at }))
  }
  const themePanel = (scope: 'slide' | 'section') => themes.data
    ? <ThemePanel key={scope} scope={scope} lessonId={id} lesson={data} section={section!} slide={slide!} themes={themes.data} store={store} busy={busy} run={run} />
    : <p>{themes.isError ? `⚠ Không tải được theme: ${themes.error.message}` : 'Đang tải…'}</p>
  const textEdit = block && editing?.id === block.id && isText(block.type)
    ? { id: block.id, onChange: (value: string) => store.get(block).change(value), onDone: doneEditing } : undefined
  shortcuts.current = (e) => {
    const target = e.target as HTMLElement
    const typing = !!target.closest('textarea, input:not([type=color], [type=checkbox], [type=file])')
    const command = e.ctrlKey || e.metaKey
    if (command) {
      // e.code không đổi theo bộ gõ
      if (e.code === 'KeyD') { e.preventDefault(); if (block && !busy) duplicate(block) }
      else if ((e.code === 'KeyZ' || e.code === 'KeyY') && !typing) {
        e.preventDefault()
        if (busy) return
        if (e.code === 'KeyY' || e.shiftKey) redo()
        else undo()
      }
      return
    }
    if (typing || target.closest('select') || !block) return
    if (e.key === 'Escape') return setBlockId(undefined)
    if (e.key === 'Enter' && target === document.body) { e.preventDefault(); return activate(block.id) }
    if ((e.key === 'Delete' || e.key === 'Backspace') && !busy && !locked) { e.preventDefault(); return removeBlock(block) }
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!move || locked) return
    e.preventDefault()
    const all = canvas.current!.measure()
    const f = all[block.id]
    const size = e.shiftKey ? 5 : 0.5
    const limit = (v: number, span: number) => Math.min(Math.max(0, 100 - span), Math.max(0, v))
    commit({ ...all, [block.id]: { ...f, x: limit(f.x + move[0] * size, f.w), y: limit(f.y + move[1] * size, f.h) } }, `nudge:${block.id}`)
  }

  const openTab = (value: (typeof PANEL_TABS)[number][0]) => { setTab(value); showPanel(true) }
  const layerName = (b: Block) => (isText(b.type) && store.get(b).text.split('\n')[0]) || b.content.title || b.media_assets?.name || TOOLS[b.type][0]
  const blockStyle = block && { saver: styleSaver(block), theme, onChange: (before: string, after: string) => recordStyle(block.id, before, after) }
  const menu = block && (
    <div className="flex gap-1 rounded-xl border border-line bg-surface p-1 shadow-lg">
      <button type="button" className={icon} aria-label={locked ? 'Mở khóa' : 'Khóa'} title={locked ? 'Mở khóa' : 'Khóa'} onClick={toggleLock}>{locked ? <Lock size={16} /> : <LockOpen size={16} />}</button>
      <button type="button" className={icon} aria-label="Nhân bản block" title="Nhân bản (Ctrl+D)" disabled={busy} onClick={() => duplicate(block)}><Copy size={16} /></button>
      <button type="button" className={icon} aria-label="Xóa block" title="Xóa (Delete)" disabled={busy || locked} onClick={() => removeBlock(block)}><Trash2 size={16} /></button>
    </div>
  )

  return (
    <main className="flex h-dvh flex-col">
      <header className="flex flex-wrap items-center gap-3 border-b border-line bg-surface px-3 py-2">
        <Link to="/lessons" aria-label="Về danh sách bài giảng" className={icon}><ArrowLeft size={18} /></Link>
        <h1 className="mr-auto truncate font-semibold">Bài {data.number}. {data.title}</h1>
        <button type="button" className={icon} aria-label="Hoàn tác" title="Hoàn tác (Ctrl+Z)" disabled={busy || !history.canUndo} onClick={undo}><Undo2 size={16} /></button>
        <button type="button" className={icon} aria-label="Làm lại" title="Làm lại (Ctrl+Y)" disabled={busy || !history.canRedo} onClick={redo}><Redo2 size={16} /></button>
        <span role="status" className="text-sm text-muted">{label}</span>
        <button type="button" className="text-sm underline disabled:opacity-40" disabled={!dirty} onClick={() => void store.flush()}>Lưu ngay</button>
        <Link to="preview" relative="path" className="text-sm underline">Xem trước</Link>
        <Link to={`/present/${id}?slide=${slide?.id ?? ''}`} className="rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-surface">Trình chiếu</Link>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <nav aria-label="Thêm vào slide" className="w-20 shrink-0 space-y-1 overflow-auto border-r border-line bg-surface p-1">
          {(Object.keys(TOOLS) as (keyof typeof TOOLS)[]).map((type) => {
            const [name, Icon] = TOOLS[type]
            return <button key={type} type="button" className={tool} disabled={busy || !slide || unplaced} onClick={() => addBlock(type)}><Icon size={22} />{name}</button>
          })}
        </nav>

        <section aria-label="Slide đang soạn" className="flex min-w-0 flex-1 flex-col">
          {/* Thanh công cụ cao cố định để slide không nhảy khi chọn block */}
          <div className="flex h-14 shrink-0 items-center justify-center px-2">
            <div role="toolbar" aria-label="Công cụ" className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-xl border border-line bg-surface p-1 shadow-sm">
              {block ? (
                <>
                  {isText(block.type)
                    ? <TextTools key={block.id} {...blockStyle!} size={parseFrame(block.frame)?.fs ?? BASE_FONT} onSize={(fs) => patchFrame(() => ({ fs }), `size:${block.id}`)} />
                    : <button type="button" className={bar} disabled={locked} onClick={() => activate(block.id)}>{block.type === 'activity' ? 'Chọn hoạt động' : 'Đổi nội dung'}</button>}
                  <button type="button" className={bar} onClick={() => openTab('effects')}><Sparkles size={16} />Hiệu ứng</button>
                  <button type="button" className={bar} onClick={() => openTab('position')}><Move size={16} />Vị trí</button>
                </>
              ) : (
                <>
                  <button type="button" className={bar} disabled={!slide} onClick={() => openTab('slide')}><Palette size={16} />Giao diện slide</button>
                  <button type="button" className={bar} disabled={!slide} onClick={() => openTab('position')}><Layers size={16} />Lớp</button>
                </>
              )}
            </div>
          </div>
          <div className="relative flex min-h-0 flex-1 flex-col">
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-surface/90 text-center">
          {(action.error ?? frames.error) && <p role="alert" className="px-3 py-1 text-sm">⚠ {(action.error ?? frames.error)!.message}</p>}
          {overflow && <p role="alert" className="px-3 py-1 text-sm">⚠ Có block lòi ra ngoài slide. Giảm cỡ chữ, dời block hoặc tách slide.</p>}
          {block && isText(block.type) && [store.get(block).status, styleSaver(block).status].includes('conflict') && <p role="alert" className="px-3 py-1 text-sm">⚠ Nội dung đã được sửa ở nơi khác. Chép lại phần vừa gõ rồi tải lại trang.</p>}
          </div>
          {/* Bấm vùng trống ngoài slide để bỏ chọn */}
          <div className="flex min-h-0 flex-1 overflow-auto p-4 [container-type:size]" onClick={(e) => e.target === e.currentTarget && setBlockId(undefined)}>
            {slide && section ? (
              <div className="m-auto shrink-0" style={{ width: `calc(min(100cqw, 100cqh * 16 / 9) * ${zoom / 100})` }}>
                <Canvas key={slide.id} ref={canvas} menu={menu} onCommit={commit} onNormalize={writeFrames} ready={!!themes.data} edit={textEdit} onActivate={activate} onClear={() => setBlockId(undefined)} className="w-full" layout={slide.layout} theme={theme} onOverflow={setOverflow}
                  selectedId={block?.id} onSelect={select}
                  blocks={slide.lesson_blocks.map((b) => ({ ...b, ...(isText(b.type) && { content: { text: store.get(b).text } }), style: JSON.parse(styleSaver(b).text) }))} />
              </div>
            ) : <p className="m-auto text-muted">Thêm section rồi thêm slide ở dải bên dưới.</p>}
          </div>
          </div>
          <div className="flex h-10 shrink-0 items-center justify-end gap-2 px-3 text-sm">
            <input type="range" className="w-40" aria-label="Thu phóng" min={25} max={200} step={5} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
            <span className="w-12 text-right">{zoom}%</span>
            <button type="button" className="underline disabled:opacity-40" disabled={zoom === 100} onClick={() => setZoom(100)}>Vừa khung</button>
          </div>
        </section>

        {slide && section && (themeOpen ? (
          <aside aria-label="Bảng chỉnh sửa" className="flex w-80 shrink-0 flex-col border-l border-line bg-surface">
            <div className="flex items-center gap-1 border-b border-line p-2 text-sm">
              {PANEL_TABS.map(([value, name]) => (
                <button key={value} type="button" aria-pressed={tab === value} className="min-h-9 flex-1 whitespace-nowrap rounded-lg px-1 font-semibold aria-pressed:bg-brand-soft" onClick={() => setTab(value)}>{name}</button>
              ))}
              <button type="button" className={icon} aria-label="Thu gọn bảng chỉnh sửa" title="Thu gọn" onClick={() => showPanel(false)}><PanelRightClose size={16} /></button>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-auto p-3 text-sm">
              {tab === 'position' ? (
                <PositionPanel blocks={slide.lesson_blocks} selectedId={block?.id} busy={busy} label={layerName} onSelect={select} onPlace={place}
                  onOrder={(ids) => { history.push({ kind: 'order', slide: slide.id, before: slide.lesson_blocks.map((b) => b.id), after: ids }); setOrder(slide.id, ids) }} />
              ) : tab === 'effects' ? (
                blockStyle ? <BoxEffects key={block!.id} {...blockStyle} /> : <p className="text-muted">Chọn một block để thêm nền, viền.</p>
              ) : tab === 'slide' ? (
                <>
                  <section className="space-y-2">
                    <h3 className="text-muted">Xếp theo mẫu</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {(Object.keys(TEMPLATES) as TemplateId[]).map((t) => (
                        <button key={t} type="button" className={wide} disabled={unplaced || slide.lesson_blocks.length === 0} onClick={() => applyTemplate(t)}>{TEMPLATES[t].name}</button>
                      ))}
                    </div>
                  </section>
                  {themePanel('slide')}
                  <button type="button" className={wide} disabled={busy} onClick={() => window.confirm('Xóa slide này?') && run(async () => { await removeRow('lesson_slides', slide.id); history.clear(); drop(slide.lesson_blocks) })}><Trash2 size={16} />Xóa slide</button>
                </>
              ) : themePanel('section')}
            </div>
          </aside>
        ) : (
          <aside className="w-20 shrink-0 space-y-1 overflow-auto border-l border-line bg-surface p-1">
            {PANEL_TABS.map(([value, name, Icon]) => (
              <button key={value} type="button" className={tool} aria-label={`Mở bảng ${name}`} onClick={() => openTab(value)}><Icon size={22} />{name}</button>
            ))}
          </aside>
        ))}
        {/* Bảng của ảnh, video, hoạt động nổi cạnh thanh công cụ trái nên slide không bị đẩy */}
        {block && !isText(block.type) && panelId === block.id && (
          <aside className="absolute inset-y-0 left-20 z-10 w-72 space-y-3 overflow-auto border-r border-line bg-surface p-3 shadow-xl">
            <button type="button" className={cn(icon, 'ml-auto')} aria-label="Thu gọn bảng" title="Thu gọn" onClick={() => setPanelId(undefined)}><X size={16} /></button>
            {block.type === 'activity' ? <ActivityBlockEditor key={block.id} block={block} onSaved={refresh} />
              : <MediaBlockEditor key={block.id} block={block} onSaved={refresh} />}
          </aside>
        )}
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
