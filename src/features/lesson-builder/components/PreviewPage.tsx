import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getLesson, LAYOUTS } from '../services/builder'

export function PreviewPage() {
  const id = useParams().lessonId!
  const lesson = useQuery({ queryKey: ['lesson-preview', id], queryFn: () => getLesson(id), gcTime: 0 })
  const [index, setIndex] = useState(0)

  if (!lesson.data) return lesson.isError ? (
    <Card role="alert"><p className="mb-3">⚠ Không tải được bài: {lesson.error.message}</p><Button onClick={() => void lesson.refetch()}>Thử lại</Button></Card>
  ) : <p className="text-muted">Đang tải…</p>

  const slides = lesson.data.lesson_sections.flatMap((s) => s.lesson_slides.map((slide) => ({ ...slide, section: s.title })))
  const current = Math.min(index, slides.length - 1)
  const slide = slides[current]

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex gap-4 text-sm text-brand underline">
        <Link to={`/lessons/${id}`}>← Soạn bài</Link>
        <Link to={`/present/${id}`}>Trình chiếu</Link>
      </div>
      {!slide ? <p className="text-muted">Bài chưa có slide nào.</p> : (
        <>
          <p className="text-sm text-muted">{lesson.data.title} · {slide.section} · Slide {current + 1}/{slides.length}</p>
          <Card className={`aspect-video overflow-auto text-xl ${(LAYOUTS[slide.layout] ?? LAYOUTS.default).className}`}>
            {slide.lesson_blocks.map((b) => b.type === 'code'
              ? <pre key={b.id} className="min-w-0 overflow-x-auto rounded-lg bg-bg p-4 text-left font-mono text-base">{b.content.text}</pre>
              : <p key={b.id} className="min-w-0 whitespace-pre-wrap break-words">{b.content.text}</p>)}
          </Card>
          <div className="flex justify-between">
            <Button disabled={current === 0} onClick={() => setIndex(current - 1)}>Slide trước</Button>
            <Button disabled={current === slides.length - 1} onClick={() => setIndex(current + 1)}>Slide sau</Button>
          </div>
        </>
      )}
    </div>
  )
}
