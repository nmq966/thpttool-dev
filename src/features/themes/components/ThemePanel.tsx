import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { updateRow, type LessonTree, type Section, type Slide } from '@/features/lesson-builder/services/builder'
import type { SaverStore } from '@/features/lesson-builder/utils/useSavers'
import { cn } from '@/lib/utils/cn'
import { stable } from '../utils/overrides'
import { countUsage, createTheme, deleteTheme, updateTheme, type LevelTable } from '../services'
import type { ThemeRow } from '../useThemes'
import { liveLevel } from '../utils/live'
import { backgroundCss, contrast, DEFAULT_THEME, resolveTheme } from '../utils/theme'
import { sanitize } from '../utils/theme'
import { BackgroundFields } from './BackgroundFields'
import { Fields, TABS } from './Fields'

const SCOPES = ['Section', 'Slide']
const RESET = { theme_id: null, theme_overrides: {}, background_asset_id: null }
const chip = 'min-h-9 rounded-lg border border-line px-3 text-sm'
const isOwn = (l: { theme_id: string | null; theme_overrides: unknown }) => l.theme_id !== null || Object.keys((l.theme_overrides ?? {}) as object).length > 0

export function ThemePanel({ lessonId, lesson, section, slide, themes, store, busy, run }: {
  lessonId: string; lesson: LessonTree; section: Section; slide: Slide; themes: ThemeRow[]; store: SaverStore; busy: boolean; run: (task: () => Promise<unknown>) => void
}) {
  const client = useQueryClient()
  const [scope, setScope] = useState(1)
  const [tab, setTab] = useState('Màu')
  const targets: [LevelTable, string, LessonTree | Section | Slide][] =
    [['lessons', lessonId, lesson], ['lesson_sections', section.id, section], ['lesson_slides', slide.id, slide]]
  const [table, id] = targets[scope + 1]
  const levels = targets.map(([t, i, row]) => liveLevel(store, t, i, row))
  const current = levels[scope + 1]
  const upToScope = resolveTheme(levels.slice(0, scope + 2), themes)
  const ratio = contrast(resolveTheme(levels, themes))
  const chosen = themes.find((t) => t.id === current.theme_id)
  const own = chosen && !chosen.is_builtin ? chosen : undefined
  const task = (fn: () => Promise<unknown>) => run(async () => {
    try { await fn() } finally { await client.invalidateQueries({ queryKey: ['themes'] }) }
  })
  const reset = async (t: LevelTable, i: string) => { store.drop(`${t}:${i}`); await updateRow(t, i, RESET) }
  const change = (next: object) => current.saver.change(stable(next))
  const ask = (title: string, value: string) => window.prompt(title, value)?.trim().slice(0, 100)

  const hiding = levels.map((l, i) => ({ i, own: i > 0 && isOwn(l) })).filter((x) => x.own)
  const changeLesson = (themeId: string | null) => {
    const custom = lesson.lesson_sections.some((s) => isOwn(s) || s.lesson_slides.some(isOwn))
    const drop = custom && window.confirm('Một số section, slide đang có giao diện riêng.\nOK: bỏ giao diện riêng, mọi slide theo theme mới.\nHủy: giữ nguyên giao diện riêng.')
    task(async () => {
      store.drop(`lessons:${lessonId}`)
      await updateRow('lessons', lessonId, { ...RESET, theme_id: themeId })
      if (!drop) return
      for (const s of lesson.lesson_sections) {
        await reset('lesson_sections', s.id)
        for (const sl of s.lesson_slides) await reset('lesson_slides', sl.id)
      }
    })
  }

  const saveNew = () => {
    const name = ask('Tên theme mới', '')
    if (name) task(async () => {
      const themeId = await createTheme(name, sanitize(upToScope), upToScope.backgroundAsset ?? null)
      await reset(table, id)
      await updateRow(table, id, { theme_id: themeId })
    })
  }
  const overwrite = () => own && task(async () => {
    const used = await countUsage(own.id)
    if (!window.confirm(`Theme “${own.name}” đang dùng ở ${used} nơi. Cập nhật sẽ đổi tất cả. Tiếp tục?`)) return
    await updateTheme(own.id, { tokens: sanitize(upToScope), background_asset_id: upToScope.backgroundAsset ?? null })
    await reset(table, id)
    await updateRow(table, id, { theme_id: own.id })
  })

  return (
    <Card className="space-y-3 p-3">
      <h2 className="font-semibold">Giao diện</h2>
      <label className="block text-sm">Theme của bài
        <select className="mt-1 min-h-10 w-full rounded-lg border border-line bg-bg px-2" disabled={busy} value={lesson.theme_id ?? ''} onChange={(e) => changeLesson(e.target.value || null)}>
          <option value="">Mặc định</option>
          {themes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      {Object.keys(levels[0].theme_overrides).length > 0 && (
        <button type="button" className="text-sm underline" disabled={busy} onClick={() => task(async () => { store.drop(`lessons:${lessonId}`); await updateRow('lessons', lessonId, { theme_overrides: {} }) })}>Bỏ tùy chỉnh cũ ở cấp bài</button>
      )}
      {hiding.map(({ i }) => (
        <p key={i} className="rounded-lg bg-brand-soft p-2 text-sm">
          {i === 1 ? 'Section' : 'Slide'} này đang dùng giao diện riêng.{' '}
          <button type="button" className="underline" disabled={busy} onClick={() => task(() => reset(targets[i][0], targets[i][1]))}>Bỏ</button>
        </p>
      ))}
      <div className="flex gap-1">
        {SCOPES.map((name, i) => <button key={name} type="button" aria-pressed={scope === i} onClick={() => setScope(i)} className={cn(chip, 'flex-1', scope === i && 'bg-brand-soft font-semibold')}>{name}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {[{ id: null, name: 'Kế thừa' }, ...themes].map((t) => (
          <button key={t.id ?? 'none'} type="button" disabled={busy} aria-pressed={current.theme_id === t.id} onClick={() => task(() => updateRow(table, id, { theme_id: t.id }))}
            className={cn('rounded-lg border-2 p-1 text-sm', current.theme_id === t.id ? 'border-brand' : 'border-line')}>
            <span className="mb-1 block h-8 rounded" style={{ background: t.id ? backgroundCss(resolveTheme([{ theme_id: t.id, theme_overrides: {} }], themes)) : backgroundCss(DEFAULT_THEME) }} />
            {t.name}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1">
        {Object.keys(TABS).map((name) => <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)} className={cn(chip, tab === name && 'bg-brand-soft font-semibold')}>{name}</button>)}
      </div>
      {tab === 'Nền' ? <BackgroundFields theme={upToScope} overrides={current.theme_overrides} onChange={change} onAsset={(asset) => task(() => updateRow(table, id, { background_asset_id: asset }))} />
        : <Fields tab={tab} theme={upToScope} overrides={current.theme_overrides} onChange={change} />}
      {upToScope.background.type === 'image' && (upToScope.background.overlayOpacity ?? 0.3) < 0.4 && <p className="text-sm">⚠ Ảnh nền có thể làm chữ khó đọc. Nên tăng Độ phủ hoặc độ đục của khung.</p>}
      {current.saver.status === 'conflict' && <p role="alert" className="text-sm">⚠ Tùy chỉnh đã được sửa ở nơi khác. Hãy tải lại trang.</p>}
      {ratio < 4.5 && <p role="alert" className="text-sm">⚠ Chữ khó đọc trên nền này (tương phản {ratio.toFixed(1)}:1).</p>}
      <div className="flex flex-wrap gap-3 text-sm underline">
        <button type="button" disabled={busy} onClick={saveNew}>Lưu thành theme mới</button>
        {own && (
          <>
            <button type="button" disabled={busy} onClick={overwrite}>Cập nhật theme này</button>
            <button type="button" disabled={busy} onClick={() => { const name = ask('Đổi tên theme', own.name); if (name) task(() => updateTheme(own.id, { name })) }}>Đổi tên</button>
            <button type="button" disabled={busy} onClick={() => window.confirm(`Xóa theme “${own.name}”?`) && task(() => deleteTheme(own.id))}>Xóa theme</button>
          </>
        )}
        <button type="button" disabled={busy} onClick={() => task(() => reset(table, id))}>Reset {SCOPES[scope].toLowerCase()} này</button>
      </div>
    </Card>
  )
}
