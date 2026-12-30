import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useBlocker, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils/cn'
import { getLesson, LAYOUTS, insertRow, move, nextPosition, removeRow, updateRow, writeStyle, type Block } from '../services/builder'
import { useSavers } from '../utils/useSavers'
import { SlideRenderer } from '@/features/themes/components/SlideRenderer'
import { ThemePanel } from '@/features/themes/components/ThemePanel'
import { useThemes } from '@/features/themes/useThemes'
import { stable } from '@/features/themes/utils/overrides'
import { liveLevel } from '@/features/themes/utils/live'
import { resolveTheme } from '@/features/themes/utils/theme'
import { MediaBlockEditor } from './MediaBlockEditor'
import { StyleBar } from './StyleBar'
import { ActivityBlockEditor } from '@/features/activities/components/ActivityBlockEditor'
import { BlockEditor } from './BlockEditor'
import { Controls } from './Controls'

const NAMES = { text: 'Văn bản', code: 'Code', image: 'Ảnh', video: 'Video', audio: 'Âm thanh', activity: 'Hoạt động' }
const isText = (type: string) => type === 'text' || type === 'code'

export function BuilderRoute() {
  const { lessonId } = useParams()
  return <BuilderPage key={lessonId} id={lessonId!} />
}

function BuilderPage({ id }: { id: string }) {
  const client = useQueryClient()
  const key = ['lesson-builder', id]
  const lesson = useQuery({ queryKey: key, queryFn: () => getLesson(id), gcTime: 0, refetchOnWindowFocus: 'always' })
  const action = useMutation({ mutationFn: (run: () => Promise<unknown>) => run(), onSettled: () => client.invalidateQueries({ queryKey: key }) })
  const themes = useThemes()
  const store = useSavers()
  const [overflow, setOverflow] = useState(false)
  const [slideId, setSlideId] = useState<string>()

  const states = store.all().map((s) => s.status)
  const dirty = states.some((s) => s !== 'saved')
  const label = states.includes('conflict') ? 'Lỗi lưu: xung đột' : states.includes('error') ? 'Lỗi lưu' : dirty ? 'Đang lưu…' : 'Đã lưu'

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

  if (!lesson.data) return lesson.isError ? (
    <Card role="alert"><p className="mb-3">⚠ Không tải được bài: {lesson.error.message}</p><Button onClick={() => void lesson.refetch()}>Thử lại</Button></Card>
  ) : <p className="text-muted">Đang tải…</p>

  const sections = lesson.data.lesson_sections
  const slides = sections.flatMap((s) => s.lesson_slides)
  const slide = slides.find((s) => s.id === slideId) ?? slides[0]
  const section = sections.find((s) => s.lesson_slides.some((sl) => sl.id === slide?.id))
  const levels = slide && section ? [liveLevel(store, 'lessons', id, lesson.data), liveLevel(store, 'lesson_sections', section.id, section), liveLevel(store, 'lesson_slides', slide.id, slide)] : []
  const rows = [lesson.data, section, slide]
  levels.forEach((l, i) => { const row = rows[i]!; queueMicrotask(() => l.saver.sync({ text: stable(row.theme_overrides), version: row.updated_at })) })
  const styleSaver = (b: Block) => {
    const snapshot = { text: stable(b.style ?? {}), version: b.updated_at }
    const saver = store.custom(`style:${b.id}`, snapshot, (text, base) => writeStyle(b.id, text, base))
    queueMicrotask(() => saver.sync(snapshot))
    return saver
  }
  const busy = action.isPending
  const run = action.mutate
  const addSlide = (sectionId: string, position: number) =>
    run(async () => setSlideId(await insertRow('lesson_slides', { section_id: sectionId, position })))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/lessons" className="text-sm text-brand underline">← Bài giảng</Link>
        <h1 className="mr-auto text-xl font-semibold">Bài {lesson.data.number}. {lesson.data.title}</h1>
        <span role="status" className="text-sm text-muted">{label}</span>
        <Link to={`/lessons/${id}/preview`} className="text-sm text-brand underline">Xem trước</Link>
        <Link to={`/present/${id}?slide=${slide?.id ?? ''}`} className="text-sm font-semibold text-brand underline">Trình chiếu</Link>
        <Button onClick={() => void store.flush()} disabled={!dirty}>Lưu ngay</Button>
      </div>
      {action.isError && <p role="alert" className="text-sm">⚠ {action.error.message}</p>}
      <div className="grid items-start gap-4 lg:grid-cols-[14rem_1fr] xl:grid-cols-[14rem_1fr_20rem]">
        <Card className="space-y-4 p-3">
          {sections.map((sec, i) => (
            <div key={sec.id}>
              <div className="flex gap-1">
                <input className="min-w-0 flex-1 rounded border border-line bg-bg px-2 text-sm font-semibold" aria-label="Tên section"
                  key={sec.title} defaultValue={sec.title}
                  onBlur={(e) => e.target.value !== sec.title && run(() => updateRow('lesson_sections', sec.id, { title: e.target.value }))} />
                <Controls name={`section ${sec.title}`} index={i} count={sections.length} busy={busy}
                  onMove={(step) => run(() => move('lesson_sections', sections, i, step))}
                  onDelete={() => run(async () => {
                    await removeRow('lesson_sections', sec.id)
                    sec.lesson_slides.flatMap((s) => s.lesson_blocks).forEach((b) => { store.drop(b.id); store.drop(`style:${b.id}`) })
                  })} />
              </div>
              {sec.lesson_slides.map((s, j) => (
                <div key={s.id} className="mt-1 flex items-center pl-3">
                  <button type="button" aria-current={s.id === slide?.id} onClick={() => setSlideId(s.id)}
                    className={cn('min-h-8 flex-1 rounded px-2 text-left text-sm', s.id === slide?.id && 'bg-brand-soft font-semibold')}>Slide {j + 1}</button>
                  <Controls name={`slide ${j + 1}`} index={j} count={sec.lesson_slides.length} busy={busy}
                    onMove={(step) => run(() => move('lesson_slides', sec.lesson_slides, j, step))}
                    onDelete={() => run(async () => {
                      await removeRow('lesson_slides', s.id)
                      s.lesson_blocks.forEach((b) => { store.drop(b.id); store.drop(`style:${b.id}`) })
                    })} />
                </div>
              ))}
              <button type="button" className="mt-1 pl-5 text-sm text-brand underline" disabled={busy}
                onClick={() => addSlide(sec.id, nextPosition(sec.lesson_slides))}>+ Slide</button>
            </div>
          ))}
          <Button disabled={busy} onClick={() => run(() => insertRow('lesson_sections', { lesson_id: id, title: 'Phần mới', position: nextPosition(sections) }))}>+ Section</Button>
        </Card>
        <div className="min-w-0 space-y-4">
        {slide && section && (
          <>
            {overflow && <p role="alert" className="text-sm">⚠ Nội dung dài quá khung slide, phần dưới bị khuất. Nên tách sang slide mới.</p>}
            <SlideRenderer className="w-full overflow-hidden rounded-xl" onOverflow={setOverflow} layout={slide.layout}
              theme={resolveTheme(levels, themes.data ?? [])}
              blocks={slide.lesson_blocks.map((b) => (isText(b.type) ? { ...b, content: { text: store.get(b).text }, style: JSON.parse(styleSaver(b).text) } : b))} />
          </>
        )}
        <Card className="min-w-0 space-y-4">
          {!slide ? <p className="text-muted">Thêm section rồi thêm slide để bắt đầu soạn.</p> : (
            <>
              <label className="block text-sm">Bố cục{' '}
                <select className="min-h-10 rounded-lg border border-line bg-bg px-3" value={slide.layout} disabled={busy}
                  onChange={(e) => { const layout = e.target.value; run(() => updateRow('lesson_slides', slide.id, { layout })) }}>
                  {Object.entries(LAYOUTS).map(([v, l]) => <option key={v} value={v}>{l.label}</option>)}
                </select>
              </label>
              {slide.lesson_blocks.length === 0 && <p className="text-muted">Slide này chưa có nội dung.</p>}
              {slide.lesson_blocks.map((b, i) => (
                <div key={b.id}>
                  <div className="mb-1 flex items-center justify-between text-sm text-muted">
                    <span>{NAMES[b.type]}</span>
                    <Controls name={`block ${i + 1}`} index={i} count={slide.lesson_blocks.length} busy={busy}
                      onMove={(step) => run(() => move('lesson_blocks', slide.lesson_blocks, i, step))}
                      onDelete={() => run(async () => { await removeRow('lesson_blocks', b.id); store.drop(b.id); store.drop(`style:${b.id}`) })} />
                  </div>
                  {isText(b.type) && <StyleBar saver={styleSaver(b)} fallbackColor={resolveTheme(levels, themes.data ?? []).colors.text} />}
                  {isText(b.type) ? <BlockEditor block={b} store={store} />
                    : b.type === 'activity' ? <ActivityBlockEditor block={b} onSaved={() => client.invalidateQueries({ queryKey: key })} />
                    : <MediaBlockEditor block={b} onSaved={() => client.invalidateQueries({ queryKey: key })} />}
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                {(Object.keys(NAMES) as (keyof typeof NAMES)[]).map((type) => (
                  <Button key={type} disabled={busy} onClick={() => run(() => insertRow('lesson_blocks', { slide_id: slide.id, type, content: isText(type) ? { text: '' } : {}, position: nextPosition(slide.lesson_blocks) }))}>
                    + {NAMES[type]}
                  </Button>
                ))}
              </div>
            </>
          )}
        </Card>
        </div>
        {slide && section && (
          <aside className="lg:col-start-2 xl:sticky xl:top-4 xl:col-start-3 xl:max-h-[calc(100dvh-2rem)] xl:overflow-auto">
            {themes.isError ? <p role="alert" className="text-sm">⚠ Không tải được theme: {themes.error.message}</p>
              : themes.data && <ThemePanel lessonId={id} lesson={lesson.data} section={section} slide={slide} themes={themes.data} store={store} busy={busy} run={run} />}
          </aside>
        )}
      </div>
    </div>
  )
}
