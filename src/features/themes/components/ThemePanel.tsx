import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { updateRow, type LessonTree, type Section, type Slide } from '@/features/lesson-builder/services/builder'
import { cn } from '@/lib/utils/cn'
import type { ThemeRow } from '../useThemes'
import { backgroundCss, contrast, DEFAULT_THEME, resolveTheme } from '../utils/theme'

const SCOPES = { lesson: 'Cả bài', section: 'Section này', slide: 'Slide này' }
const RESET = { theme_id: null, theme_overrides: {}, background_asset_id: null }

export function ThemePanel({ lessonId, lesson, section, slide, themes, busy, run }: {
  lessonId: string; lesson: LessonTree; section: Section; slide: Slide; themes: ThemeRow[]; busy: boolean; run: (task: () => Promise<unknown>) => void
}) {
  const [scope, setScope] = useState<keyof typeof SCOPES>('lesson')
  const [table, id, level] = scope === 'lesson' ? ['lessons' as const, lessonId, lesson]
    : scope === 'section' ? ['lesson_sections' as const, section.id, section] : ['lesson_slides' as const, slide.id, slide]
  const ratio = contrast(resolveTheme([lesson, section, slide], themes))
  const apply = (row: object) => run(() => updateRow(table, id, row))

  const resetBelow = () => window.confirm('Xóa theme và tùy chỉnh riêng của mọi section, slide trong bài?') && run(async () => {
    for (const s of lesson.lesson_sections) {
      await updateRow('lesson_sections', s.id, RESET)
      for (const sl of s.lesson_slides) await updateRow('lesson_slides', sl.id, RESET)
    }
  })

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-semibold">Giao diện</h2>
        {Object.entries(SCOPES).map(([v, name]) => (
          <button key={v} type="button" aria-pressed={scope === v} onClick={() => setScope(v as keyof typeof SCOPES)}
            className={cn('min-h-9 rounded-lg border border-line px-3 text-sm', scope === v && 'bg-brand-soft font-semibold')}>{name}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[{ id: null, name: scope === 'lesson' ? 'Mặc định' : 'Kế thừa', tokens: DEFAULT_THEME }, ...themes].map((t) => (
          <button key={t.id ?? 'none'} type="button" disabled={busy} aria-pressed={level.theme_id === t.id} onClick={() => apply({ theme_id: t.id })}
            className={cn('rounded-lg border-2 p-1 text-sm', level.theme_id === t.id ? 'border-brand' : 'border-line')}>
            <span className="mb-1 block h-8 rounded" style={{ background: t.id ? backgroundCss(resolveTheme([{ theme_id: t.id, theme_overrides: {} }], themes)) : 'var(--bg)' }} />
            {t.name}
          </button>
        ))}
      </div>
      {themes.length === 0 && <p className="text-sm text-muted">Chưa có theme. Chạy supabase/seed_themes.sql.</p>}
      {ratio < 4.5 && <p role="alert" className="text-sm">⚠ Chữ khó đọc trên nền này (tương phản {ratio.toFixed(1)}:1).</p>}
      <div className="flex flex-wrap gap-4 text-sm">
        <button type="button" className="underline" disabled={busy} onClick={() => apply(RESET)}>Reset cấp này</button>
        {scope === 'lesson' && <button type="button" className="underline" disabled={busy} onClick={resetBelow}>Cho mọi slide dùng theme của bài</button>}
      </div>
    </Card>
  )
}
