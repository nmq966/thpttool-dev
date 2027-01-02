import { stable } from '@/features/themes/utils/overrides'
import { cn } from '@/lib/utils/cn'
import { parseStyle, type BlockStyle } from '../utils/style'
import type { Saver } from '../utils/saver'

const btn = 'min-h-9 min-w-9 rounded-lg border border-line px-2 text-sm'

export function StyleBar({ saver, fallbackColor, onChange }: { saver: Saver; fallbackColor: string; onChange: (before: string, after: string) => void }) {
  const style = parseStyle(JSON.parse(saver.text))
  const save = (next: string) => {
    if (next === saver.text) return
    onChange(saver.text, next)
    saver.change(next)
  }
  const set = (patch: BlockStyle) => save(stable(parseStyle({ ...style, ...patch })))
  return (
    <div role="group" aria-label="Định dạng block" className="mb-2 flex flex-wrap items-center gap-2">
      <button type="button" className={cn(btn, 'font-bold', style.bold && 'bg-brand-soft')} aria-label="Đậm" aria-pressed={!!style.bold} onClick={() => set({ bold: !style.bold })}>B</button>
      <button type="button" className={cn(btn, 'italic', style.italic && 'bg-brand-soft')} aria-label="Nghiêng" aria-pressed={!!style.italic} onClick={() => set({ italic: !style.italic })}>I</button>
      <input type="color" className={cn(btn, 'w-12 p-1')} aria-label="Màu chữ" title="Màu chữ" value={style.color ?? fallbackColor} onChange={(e) => set({ color: e.target.value })} />
      <select className={cn(btn, 'bg-bg')} aria-label="Cỡ chữ" value={style.size ?? 1} onChange={(e) => set({ size: Number(e.target.value) })}>
        {[0.6, 0.8, 1, 1.25, 1.5, 2].map((v) => <option key={v} value={v}>{v * 100}%</option>)}
      </select>
      <select className={cn(btn, 'bg-bg')} aria-label="Căn lề" value={style.align ?? ''} onChange={(e) => set({ align: (e.target.value || undefined) as BlockStyle['align'] })}>
        <option value="">Theo theme</option><option value="left">Trái</option><option value="center">Giữa</option><option value="right">Phải</option>
      </select>
      <button type="button" className="text-sm underline disabled:opacity-40" disabled={Object.keys(style).length === 0} onClick={() => save('{}')}>Về theo theme</button>
      {saver.status === 'conflict' && <p role="alert" className="w-full text-sm">⚠ Định dạng đã được sửa ở nơi khác. Hãy tải lại trang.</p>}
    </div>
  )
}
