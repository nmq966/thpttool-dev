import { AlignCenter, AlignLeft, AlignRight, Minus, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { stable } from '@/features/themes/utils/overrides'
import { FONTS, type Theme } from '@/features/themes/utils/theme'
import { cn } from '@/lib/utils/cn'
import { parseStyle, type BlockStyle } from '../utils/style'
import type { Saver } from '../utils/saver'

const btn = 'grid h-9 min-w-9 shrink-0 place-items-center rounded-lg border border-line px-2 text-sm'
const fontName = (id: string) => id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')
const ALIGN = [['left', 'Trái', AlignLeft], ['center', 'Giữa', AlignCenter], ['right', 'Phải', AlignRight]] as const

interface Props { saver: Saver; theme: Theme; onChange: (before: string, after: string) => void }

/** Định dạng riêng của một block; giá trị chưa đặt thì theo theme */
function useStyle({ saver, onChange }: Omit<Props, 'theme'>) {
  const style = parseStyle(JSON.parse(saver.text))
  const save = (next: string) => {
    if (next === saver.text) return
    onChange(saver.text, next)
    saver.change(next)
  }
  const set = (patch: BlockStyle) => save(stable(parseStyle({ ...style, ...patch })))
  return { style, set, reset: () => save('{}') }
}

/** Phần định dạng chữ trên thanh công cụ phía trên slide. Cỡ chữ lưu theo frame nên được truyền từ ngoài. */
export function TextTools({ size, onSize, theme, ...props }: Props & { size: number; onSize: (size: number) => void }) {
  const { style, set, reset } = useStyle(props)
  const shown = Math.round(size * (style.size ?? 1) * 10)
  const resize = (next: number) => {
    onSize(Math.min(200, Math.max(8, next)) / 10)
    if (style.size) set({ size: undefined })
  }
  return (
    <div role="group" aria-label="Định dạng chữ" className="flex items-center gap-1.5">
      <select className={cn(btn, 'bg-bg')} aria-label="Font" value={style.font ?? ''} onChange={(e) => set({ font: (e.target.value || undefined) as BlockStyle['font'] })}>
        <option value="">Font theo slide</option>
        {Object.keys(FONTS).map((f) => <option key={f} value={f}>{fontName(f)}</option>)}
      </select>
      <button type="button" className={btn} aria-label="Giảm cỡ chữ" onClick={() => resize(shown - 2)}><Minus size={14} /></button>
      <span className="w-8 shrink-0 text-center text-sm" aria-label="Cỡ chữ">{shown}</span>
      <button type="button" className={btn} aria-label="Tăng cỡ chữ" onClick={() => resize(shown + 2)}><Plus size={14} /></button>
      <input type="color" className={cn(btn, 'w-11 p-1')} aria-label="Màu chữ" title="Màu chữ" value={style.color ?? theme.colors.text} onChange={(e) => set({ color: e.target.value })} />
      <button type="button" className={cn(btn, 'font-bold', style.bold && 'bg-brand-soft')} aria-label="Đậm" aria-pressed={!!style.bold} onClick={() => set({ bold: !style.bold })}>B</button>
      <button type="button" className={cn(btn, 'italic', style.italic && 'bg-brand-soft')} aria-label="Nghiêng" aria-pressed={!!style.italic} onClick={() => set({ italic: !style.italic })}>I</button>
      {ALIGN.map(([value, name, Icon]) => (
        <button key={value} type="button" className={cn(btn, style.align === value && 'bg-brand-soft')} aria-label={`Căn ${name.toLowerCase()}`} title={`Căn ${name.toLowerCase()}`} aria-pressed={style.align === value}
          onClick={() => set({ align: style.align === value ? undefined : value })}><Icon size={16} /></button>
      ))}
      <select className={cn(btn, 'bg-bg')} aria-label="Giãn dòng" title="Giãn dòng" value={style.lineHeight ?? ''} onChange={(e) => set({ lineHeight: e.target.value ? Number(e.target.value) : undefined })}>
        <option value="">Giãn dòng</option>
        {[1, 1.2, 1.4, 1.6, 2].map((v) => <option key={v} value={v}>{v}</option>)}
      </select>
      <button type="button" className="shrink-0 px-1 text-sm underline disabled:opacity-40" disabled={Object.keys(style).length === 0} onClick={reset}>Về mặc định</button>
    </div>
  )
}

const Row = ({ label, children }: { label: string; children: ReactNode }) => <label className="flex items-center justify-between gap-2"><span>{label}</span>{children}</label>

/** Tab Hiệu ứng: nền, viền, bo góc */
export function BoxEffects({ theme, ...props }: Props) {
  const { style, set } = useStyle(props)
  const range = (label: string, value: number, min: number, max: number, step: number, key: 'bgOpacity' | 'borderWidth' | 'radius') => (
    <Row label={label}><input type="range" className="w-40" min={min} max={max} step={step} value={value} onChange={(e) => set({ [key]: Number(e.target.value) })} /></Row>
  )
  const toggleColor = (label: string, key: 'bg' | 'border', fallback: string) => (
    <div className="flex items-center justify-between gap-2">
      <label className="flex min-h-9 items-center gap-2"><input type="checkbox" checked={!!style[key]} onChange={(e) => set({ [key]: e.target.checked ? fallback : undefined })} />{label}</label>
      {style[key] && <input type="color" className="h-9 w-40 rounded-lg border border-line bg-bg p-1" aria-label={`Màu ${label.toLowerCase()}`} value={style[key]} onChange={(e) => set({ [key]: e.target.value })} />}
    </div>
  )
  return (
    <section className="space-y-2">
      <h3 className="text-muted">Nền và viền</h3>
      {toggleColor('Nền', 'bg', theme.frame.fill)}
      {style.bg && range('Độ đục', style.bgOpacity ?? 1, 0, 1, 0.05, 'bgOpacity')}
      {toggleColor('Viền', 'border', theme.colors.accent)}
      {style.border && range('Độ dày', style.borderWidth ?? 2, 1, 6, 1, 'borderWidth')}
      {range('Bo góc', style.radius ?? 0, 0, 5, 0.2, 'radius')}
      {props.saver.status === 'conflict' && <p role="alert">⚠ Định dạng đã được sửa ở nơi khác. Hãy tải lại trang.</p>}
    </section>
  )
}
