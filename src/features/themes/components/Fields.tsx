import { setValue, unset, type Overrides } from '../utils/overrides'
import { FONTS, type Theme } from '../utils/theme'

type Field = [group: 'colors' | 'typography' | 'layout' | 'frame', key: string, label: string, kind: 'color' | [number, number, number] | Record<string, string>]

const fonts = Object.fromEntries(Object.keys(FONTS).map((f) => [f, f.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')]))
const LEVELS = { off: 'Tắt', sm: 'Nhẹ', md: 'Vừa', lg: 'Mạnh' }
export const TABS: Record<string, Field[]> = {
  'Màu': [['colors', 'text', 'Chữ', 'color'], ['colors', 'accent', 'Nhấn', 'color']],
  'Chữ': [['typography', 'body', 'Font nội dung', fonts], ['typography', 'code', 'Font code', fonts], ['typography', 'scale', 'Cỡ chữ', [0.7, 1.6, 0.05]],
    ['typography', 'lineHeight', 'Giãn dòng', [1, 2, 0.05]], ['layout', 'align', 'Căn lề', { left: 'Trái', center: 'Giữa' }],
    ['layout', 'padding', 'Lề trong', [0, 10, 0.5]], ['layout', 'gap', 'Khoảng cách', [0, 8, 0.5]]],
  'Khung': [['frame', 'fill', 'Màu khung', 'color'], ['frame', 'opacity', 'Độ đục', [0, 1, 0.05]], ['frame', 'radius', 'Bo góc', [0, 5, 0.2]],
    ['frame', 'borderColor', 'Màu viền', 'color'], ['frame', 'borderWidth', 'Độ dày viền', [0, 6, 1]], ['frame', 'shadow', 'Đổ bóng', LEVELS],
    ['frame', 'blur', 'Làm mờ', LEVELS], ['frame', 'glow', 'Phát sáng', LEVELS]],
  'Nền': [],
}

const input = 'min-h-9 w-36 rounded-lg border border-line bg-bg px-2'

function Line({ label, custom, onReset, children }: { label: string; custom: boolean; onReset: () => void; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <label className="flex flex-1 items-center justify-between gap-2"><span>{label}{custom && ' •'}</span>{children}</label>
      <button type="button" className="w-6 disabled:opacity-20" disabled={!custom} aria-label={`Đặt lại ${label}`} title="Về giá trị kế thừa" onClick={onReset}>↺</button>
    </div>
  )
}

export function Fields({ tab, theme, overrides, onChange }: { tab: string; theme: Theme; overrides: Overrides; onChange: (next: Overrides) => void }) {
  if (tab === 'Nền') {
    const bg = theme.background
    const custom = 'background' in overrides
    const put = (patch: Partial<Theme['background']>) => onChange({ ...overrides, background: { ...bg, ...patch } })
    const reset = () => onChange(unset(overrides, 'background'))
    const stops = [bg.stops[0], bg.stops[1] ?? bg.stops[0]]
    return (
      <>
        <Line label="Kiểu nền" custom={custom} onReset={reset}>
          <select className={input} value={bg.type} onChange={(e) => put({ type: e.target.value as 'solid' | 'gradient', stops })}>
            <option value="solid">Một màu</option><option value="gradient">Chuyển màu</option>
          </select>
        </Line>
        {(bg.type === 'gradient' ? [0, 1] : [0]).map((i) => (
          <Line key={i} label={`Màu ${i + 1}`} custom={custom} onReset={reset}>
            <input type="color" className={input} value={stops[i]} onChange={(e) => put({ stops: stops.map((s, j) => (j === i ? e.target.value : s)) })} />
          </Line>
        ))}
        {bg.type === 'gradient' && <Line label="Góc" custom={custom} onReset={reset}><input type="range" className="w-36" min={0} max={360} step={5} value={bg.angle} onChange={(e) => put({ angle: Number(e.target.value) })} /></Line>}
      </>
    )
  }
  return TABS[tab].map(([group, key, label, kind]) => {
    const value = (theme[group] as Record<string, string | number>)[key]
    const set = (v: string | number) => onChange(setValue(overrides, group, key, v))
    return (
      <Line key={key} label={label} custom={key in ((overrides[group] as object) ?? {})} onReset={() => onChange(unset(overrides, group, key))}>
        {kind === 'color' ? <input type="color" className={input} value={value} onChange={(e) => set(e.target.value)} />
          : Array.isArray(kind) ? <input type="range" className="w-36" min={kind[0]} max={kind[1]} step={kind[2]} value={value} onChange={(e) => set(Number(e.target.value))} />
          : <select className={input} value={value} onChange={(e) => set(e.target.value)}>{Object.entries(kind).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>}
      </Line>
    )
  })
}
