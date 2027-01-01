import { memo, useState } from 'react'
import { SlideRenderer } from '@/features/themes/components/SlideRenderer'
import { resolveTheme, type Level, type Theme } from '@/features/themes/utils/theme'
import { cn } from '@/lib/utils/cn'
import type { LessonTree, Section, Slide } from '../services/builder'

// Hình thu nhỏ chỉ vẽ lại khi slide hoặc theme của nó đổi
const Thumb = memo(
  ({ slide, theme }: { slide: Slide; theme: Theme }) => <SlideRenderer thumbnail layout={slide.layout} blocks={slide.lesson_blocks} theme={theme} />,
  (a, b) => a.slide === b.slide && JSON.stringify(a.theme) === JSON.stringify(b.theme),
)

const link = 'text-xs underline disabled:opacity-40'

export function Filmstrip({ lesson, themes, currentId, busy, onSelect, onDrop, onAddSlide, onAddSection, onRename, onRemoveSection, onMoveSection }: {
  lesson: LessonTree; themes: Parameters<typeof resolveTheme>[1]; currentId?: string; busy: boolean
  onSelect: (id: string) => void; onDrop: (slideId: string, section: Section, index: number) => void
  onAddSlide: (section: Section) => void; onAddSection: () => void; onRename: (section: Section, title: string) => void; onRemoveSection: (section: Section) => void
  onMoveSection: (index: number, step: -1 | 1) => void
}) {
  const [dragging, setDragging] = useState<string>()
  let number = 0
  const drop = (section: Section, index: number) => { if (dragging && !busy) onDrop(dragging, section, index); setDragging(undefined) }
  const thumb = (section: Section, slide: Slide, index: number) => (
    <div key={slide.id} draggable={!busy} onDragStart={(e) => { e.dataTransfer.setData('text/plain', slide.id); setDragging(slide.id) }}
      onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); drop(section, index) }}
      className={cn('relative w-36 shrink-0 cursor-grab overflow-hidden rounded-lg border-2', slide.id === currentId ? 'border-brand' : 'border-line')}>
      <Thumb slide={slide} theme={resolveTheme([lesson, section, slide] as Level[], themes)} />
      <button type="button" className="absolute inset-0" aria-label={`Slide ${number + 1}`} aria-current={slide.id === currentId} onClick={() => onSelect(slide.id)} />
      <span className="pointer-events-none absolute bottom-0 left-0 rounded-tr bg-surface px-1.5 text-xs">{++number}</span>
    </div>
  )
  return (
    <div className="flex gap-4 overflow-x-auto border-t border-line bg-surface p-2">
      {lesson.lesson_sections.map((section, at) => (
        <div key={section.id} className="shrink-0" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); drop(section, section.lesson_slides.length) }}>
          <div className="mb-1 flex items-center gap-2">
            <input className="w-32 rounded border border-line bg-bg px-1 text-xs font-semibold" aria-label="Tên section" key={section.title} defaultValue={section.title}
              onBlur={(e) => e.target.value !== section.title && onRename(section, e.target.value)} />
            <button type="button" className={link} aria-label={`Đưa ${section.title} sang trái`} disabled={busy || at === 0} onClick={() => onMoveSection(at, -1)}>←</button>
            <button type="button" className={link} aria-label={`Đưa ${section.title} sang phải`} disabled={busy || at === lesson.lesson_sections.length - 1} onClick={() => onMoveSection(at, 1)}>→</button>
            <button type="button" className={link} disabled={busy} onClick={() => window.confirm(`Xóa section “${section.title}” và mọi slide trong đó?`) && onRemoveSection(section)}>Xóa</button>
          </div>
          <div className="flex gap-2">
            {section.lesson_slides.map((slide, i) => thumb(section, slide, i))}
            <button type="button" className="aspect-video w-20 shrink-0 self-center rounded-lg border-2 border-dashed border-line text-xl" aria-label={`Thêm slide vào ${section.title}`} disabled={busy} onClick={() => onAddSlide(section)}>+</button>
          </div>
        </div>
      ))}
      <button type="button" className="shrink-0 self-center rounded-lg border border-line px-3 py-2 text-sm" disabled={busy} onClick={onAddSection}>+ Section</button>
    </div>
  )
}
