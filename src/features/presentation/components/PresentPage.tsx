import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, EyeOff, List, Maximize, Menu, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { createSession } from '@/features/sessions/services/sessions'
import type { Question } from '@/features/activities/utils/activity'
import { Button } from '@/components/ui/button'
import { getLesson } from '@/features/lesson-builder/services/builder'
import { cn } from '@/lib/utils/cn'
import { keyToAction, step, type Action } from '../utils/keys'
import { Backdrop } from '@/features/themes/components/Backdrop'
import { SlideRenderer } from '@/features/themes/components/SlideRenderer'
import { useThemes } from '@/features/themes/useThemes'
import { resolveTheme } from '@/features/themes/utils/theme'

const btn = 'grid size-11 place-items-center rounded-lg hover:bg-brand-soft disabled:opacity-30'

export function PresentPage() {
  const id = useParams().lessonId!
  const [params] = useSearchParams()
  // Dữ liệu đứng yên trong lúc chiếu, không tải lại khi đổi cửa sổ
  const lesson = useQuery({ queryKey: ['presentation', id], queryFn: () => getLesson(id), gcTime: 0, staleTime: Infinity, refetchOnReconnect: false })
  const themes = useThemes()
  const navigate = useNavigate()
  const [plain, setPlain] = useState(false)
  const [index, setIndex] = useState<number>()
  const [toolbar, setToolbar] = useState(true)
  const [outline, setOutline] = useState(false)
  const [notice, setNotice] = useState('')

  const slides = lesson.data?.lesson_sections.flatMap((s) => s.lesson_slides.map((slide) => ({ ...slide, section: s.title, parent: s }))) ?? []
  const count = slides.length
  const start = Math.max(0, slides.findIndex((s) => s.id === params.get('slide')))
  const current = Math.min(index ?? start, Math.max(0, count - 1))
  const slide = slides[current]

  const act = useCallback((action: Action) => {
    if (action === 'toolbar') setToolbar((v) => !v)
    else if (action === 'outline') setOutline((v) => !v)
    else if (action === 'fullscreen') {
      const run = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
      Promise.resolve(run).catch(() => setNotice('Trình duyệt không cho mở toàn màn hình.'))
    } else setIndex(step(current, action, count))
  }, [current, count])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Escape') return setOutline(false)
      // Space trên nút đang focus sẽ bấm nút đó, không chuyển slide
      if (e.key === ' ' && (e.target as HTMLElement).closest('button, a')) return
      if ((e.target as HTMLElement).closest('video, audio')) return
      const action = keyToAction(e.key)
      if (action) { e.preventDefault(); act(action) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [act])

  useEffect(() => {
    document.body.classList.add('presenting')
    return () => {
      document.body.classList.remove('presenting')
      if (document.fullscreenElement) void document.exitFullscreen()
    }
  }, [])

  const exit = <Link to={`/lessons/${id}`} className={btn} aria-label="Thoát trình chiếu" title="Thoát"><X /></Link>

  if (!slide || themes.isPending) return (
    <main className="grid min-h-dvh place-content-center gap-4 p-8 text-center">
      <p role={lesson.isError ? 'alert' : undefined}>{lesson.isError ? `⚠ Không tải được bài: ${lesson.error.message}` : lesson.data && !slide ? 'Bài chưa có slide nào.' : 'Đang tải…'}</p>
      {lesson.isError && <Button onClick={() => void lesson.refetch()}>Thử lại</Button>}
      <Link to={`/lessons/${id}`} className="text-brand underline">Về trang soạn bài</Link>
    </main>
  )

  const theme = resolveTheme([lesson.data!, slide.parent, slide], themes.data ?? [])

  return (
    <main className="fixed inset-0 isolate grid place-items-center overflow-hidden bg-bg">
      <Backdrop theme={theme} />
      <SlideRenderer key={slide.id} bare plain={plain}
        onStart={(block) => void createSession(block.content.title ?? '', block.content.questions as Question[])
          .then((session) => navigate(`/host/${session}?back=${encodeURIComponent(`/present/${id}?slide=${slide.id}`)}`))
          .catch((e: Error) => setNotice(e.message))} theme={theme} layout={slide.layout} blocks={slide.lesson_blocks}
        className="w-[min(100vw,calc(100dvh*16/9))]" onClick={() => !window.getSelection()?.toString() && act('next')} />
      <div className="fixed inset-x-0 top-0 h-1.5 bg-line" role="progressbar" aria-label="Tiến độ" aria-valuemin={1} aria-valuemax={count} aria-valuenow={current + 1}>
        <div className="h-full bg-brand" style={{ width: `${((current + 1) / count) * 100}%` }} />
      </div>
      {notice && <p role="alert" className="fixed top-4 rounded bg-surface p-3 text-sm">{notice}</p>}
      {outline && (
        <nav aria-label="Mục lục" className="fixed inset-y-0 left-0 w-80 max-w-[85vw] overflow-auto border-r border-line bg-surface p-4">
          {slides.map((s, i) => (
            <div key={s.id}>
              {s.section !== slides[i - 1]?.section && <h2 className="mt-3 mb-1 font-semibold">{s.section || 'Phần chưa đặt tên'}</h2>}
              <button type="button" aria-current={i === current} onClick={() => { setIndex(i); setOutline(false) }}
                className={cn('block w-full truncate rounded px-3 py-2 text-left text-sm', i === current && 'bg-brand-soft font-semibold')}>
                {i + 1}. {s.lesson_blocks.find((b) => b.type === 'text')?.content.text?.split('\n')[0] || 'Slide'}
              </button>
            </div>
          ))}
        </nav>
      )}
      {toolbar ? (
        <div role="toolbar" aria-label="Điều khiển trình chiếu" className="fixed bottom-3 flex items-center gap-1 rounded-xl border border-line bg-surface/95 p-1 shadow-lg">
          <button type="button" className={btn} aria-label="Mục lục" title="Mục lục (M)" onClick={() => act('outline')}><List /></button>
          <button type="button" className={btn} aria-label="Slide trước" title="Trước (←)" disabled={current === 0} onClick={() => act('prev')}><ChevronLeft /></button>
          <span className="px-2 text-sm tabular-nums">{current + 1}/{count}</span>
          <button type="button" className={btn} aria-label="Slide sau" title="Sau (→)" disabled={current === count - 1} onClick={() => act('next')}><ChevronRight /></button>
          <button type="button" className={btn} aria-label="Toàn màn hình" title="Toàn màn hình (F)" onClick={() => act('fullscreen')}><Maximize /></button>
          <button type="button" className={btn} aria-label="Ẩn thanh công cụ" title="Ẩn (T)" onClick={() => act('toolbar')}><EyeOff /></button>
          <button type="button" className="min-h-11 rounded-lg px-2 text-sm hover:bg-brand-soft" aria-pressed={plain} onClick={() => setPlain((v) => !v)}>{plain ? 'Bật hiệu ứng' : 'Tắt hiệu ứng'}</button>
          {exit}
        </div>
      ) : (
        <button type="button" className={cn(btn, 'fixed right-3 bottom-3 opacity-30 hover:opacity-100')} aria-label="Hiện thanh công cụ" onClick={() => act('toolbar')}><Menu /></button>
      )}
    </main>
  )
}
