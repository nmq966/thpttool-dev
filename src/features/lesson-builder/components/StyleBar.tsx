import type { ReactNode } from 'react'
import { stable } from '@/features/themes/utils/overrides'
import { FONTS, type Theme } from '@/features/themes/utils/theme'
import { cn } from '@/lib/utils/cn'
import { parseStyle, type BlockStyle } from '../utils/style'
import type { Saver } from '../utils/saver'

const btn = 'min-h-9 min-w-9 rounded-lg border border-line px-2 text-sm'
const field = 'min-h-9 w-40 rounded-lg border border-line bg-bg px-2'
const fontName = (id: string) => id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')

const Row = ({ label, children }: { label: string; children: ReactNode }) => <label className="flex items-center justify-between gap-2"><span>{label}</span>{children}</label>

/** Định dạng riêng của một block; giá trị chưa đặt thì theo theme */
export function StyleBar({ saver, text, theme, onChange }: { saver: Saver; text: boolean; theme: Theme; onChange: (before: string, after: string) => void }) {
  const style = parseStyle(JSON.parse(saver.text))
  const save = (next: string) => {
    if (next === saver.text) return
    onChange(saver.text, next)
    saver.change(next)
  }
  const set = (patch: BlockStyle) => save(stable(parseStyle({ ...style, ...patch })))
  const range = (label: string, value: number, min: number, max: number, step: number, key: 'lineHeight' | 'bgOpacity' | 'borderWidth' | 'radius') => (
    <Row label={label}><input type="range" className="w-40" min={min} max={max} step={step} value={value} onChange={(e) => set({ [key]: Number(e.target.value) })} /></Row>
  )
  const toggleColor = (label: string, key: 'bg' | 'border', fallback: string) => (
    <div className="flex items-center justify-between gap-2">
      <label className="flex min-h-9 items-center gap-2"><input type="checkbox" checked={!!style[key]} onChange={(e) => set({ [key]: e.target.checked ? fallback : undefined })} />{label}</label>
      {style[key] && <input type="color" className={cn(field, 'p-1')} aria-label={`Màu ${label.toLowerCase()}`} value={style[key]} onChange={(e) => set({ [key]: e.target.value })} />}
    </div>
  )

  return (
    <div role="group" aria-label="Định dạng block" className="space-y-4">
      {text && (
        <section className="space-y-2">
          <h3 className="text-muted">Chữ</h3>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={cn(btn, 'font-bold', style.bold && 'bg-brand-soft')} aria-label="Đậm" aria-pressed={!!style.bold} onClick={() => set({ bold: !style.bold })}>B</button>
            <button type="button" className={cn(btn, 'italic', style.italic && 'bg-brand-soft')} aria-label="Nghiêng" aria-pressed={!!style.italic} onClick={() => set({ italic: !style.italic })}>I</button>
            <input type="color" className={cn(btn, 'w-12 p-1')} aria-label="Màu chữ" title="Màu chữ" value={style.color ?? theme.colors.text} onChange={(e) => set({ color: e.target.value })} />
            <select className={cn(btn, 'bg-bg')} aria-label="Cỡ chữ" value={style.size ?? 1} onChange={(e) => set({ size: Number(e.target.value) })}>
              {[0.6, 0.8, 1, 1.25, 1.5, 2].map((v) => <option key={v} value={v}>{v * 100}%</option>)}
            </select>
          </div>
          <Row label="Căn lề">
            <select className={field} value={style.align ?? ''} onChange={(e) => set({ align: (e.target.value || undefined) as BlockStyle['align'] })}>
              <option value="">Theo slide</option><option value="left">Trái</option><option value="center">Giữa</option><option value="right">Phải</option>
            </select>
          </Row>
          <Row label="Font">
            <select className={field} value={style.font ?? ''} onChange={(e) => set({ font: (e.target.value || undefined) as BlockStyle['font'] })}>
              <option value="">Theo slide</option>
              {Object.keys(FONTS).map((f) => <option key={f} value={f}>{fontName(f)}</option>)}
            </select>
          </Row>
          {range('Giãn dòng', style.lineHeight ?? theme.typography.lineHeight, 1, 2, 0.05, 'lineHeight')}
        </section>
      )}
      <section className="space-y-2">
        <h3 className="text-muted">Nền và viền</h3>
        {toggleColor('Nền', 'bg', theme.frame.fill)}
        {style.bg && range('Độ đục', style.bgOpacity ?? 1, 0, 1, 0.05, 'bgOpacity')}
        {toggleColor('Viền', 'border', theme.colors.accent)}
        {style.border && range('Độ dày', style.borderWidth ?? 2, 1, 6, 1, 'borderWidth')}
        {range('Bo góc', style.radius ?? 0, 0, 5, 0.2, 'radius')}
      </section>
      <button type="button" className="underline disabled:opacity-40" disabled={Object.keys(style).length === 0} onClick={() => save('{}')}>Về mặc định</button>
      {saver.status === 'conflict' && <p role="alert">⚠ Định dạng đã được sửa ở nơi khác. Hãy tải lại trang.</p>}
    </div>
  )
}
