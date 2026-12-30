import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { listAssets, upload } from '@/features/media-library/services/media'
import { TYPES } from '@/features/media-library/utils/files'
import { unset, type Overrides } from '../utils/overrides'
import { PATTERNS, PRESETS, type Theme } from '../utils/theme'

const input = 'min-h-9 w-36 rounded-lg border border-line bg-bg px-2'
const row = 'flex items-center justify-between gap-2 text-sm'
type Bg = Theme['background']

export function BackgroundFields({ theme, overrides, onChange, onAsset }: {
  theme: Theme; overrides: Overrides; onChange: (next: Overrides) => void; onAsset: (id: string | null) => void
}) {
  const client = useQueryClient()
  const assets = useQuery({ queryKey: ['media', 'assets'], queryFn: listAssets })
  const add = useMutation({
    mutationFn: (file: File) => upload(file, null),
    onSuccess: async (id) => { await client.invalidateQueries({ queryKey: ['media'] }); onAsset(id); put({ type: 'image' }) },
  })
  const bg = theme.background
  const put = (patch: Partial<Bg>) => onChange({ ...overrides, background: { ...bg, ...patch } })
  const color = (label: string, value: string, set: (v: string) => void) =>
    <label className={row}>{label}<input type="color" className={input} value={value} onChange={(e) => set(e.target.value)} /></label>
  const range = (label: string, value: number, min: number, max: number, step: number, set: (v: number) => void) =>
    <label key={label} className={row}>{label}<input type="range" className="w-36" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} /></label>
  const select = (label: string, value: string, options: Record<string, string>, set: (v: string) => void) =>
    <label className={row}>{label}<select className={input} value={value} onChange={(e) => set(e.target.value)}>{Object.entries(options).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
  const second = bg.stops[1] ?? bg.stops[0]

  return (
    <>
      {select('Kiểu nền', bg.type, { solid: 'Một màu', gradient: 'Chuyển màu', preset: 'Mẫu nền', image: 'Ảnh' }, (type) => put({ type: type as Bg['type'] }))}
      {bg.type === 'solid' && color('Màu', bg.stops[0], (v) => put({ stops: [v] }))}
      {bg.type === 'gradient' && (
        <>
          {color('Màu 1', bg.stops[0], (v) => put({ stops: [v, second] }))}
          {color('Màu 2', second, (v) => put({ stops: [bg.stops[0], v] }))}
          {range('Góc', bg.angle, 0, 360, 5, (angle) => put({ angle }))}
        </>
      )}
      {bg.type === 'preset' && select('Mẫu', bg.preset ?? 'aurora', Object.fromEntries(Object.entries(PRESETS).map(([v, p]) => [v, p.name])),
        (preset) => put({ preset, stops: PRESETS[preset].stops }))}
      {bg.type === 'image' && (
        <>
          {select('Ảnh', theme.backgroundAsset ?? '', { '': '— Chưa chọn —', ...Object.fromEntries((assets.data ?? []).filter((a) => TYPES[a.mime_type]?.kind === 'image').map((a) => [a.id, a.name])) },
            (id) => { onAsset(id || null); put({ type: 'image' }) })}
          <label className="block text-sm">Tải ảnh mới
            <input type="file" className="block w-full" disabled={add.isPending} accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) add.mutate(file) }} />
          </label>
          {(add.error ?? assets.error) && <p role="alert" className="text-sm">⚠ {(add.error ?? assets.error)!.message}</p>}
          {select('Hiển thị', bg.fit ?? 'cover', { cover: 'Phủ kín', contain: 'Vừa khung', tile: 'Lặp' }, (fit) => put({ fit: fit as Bg['fit'] }))}
          {range('Ngang', bg.x ?? 50, 0, 100, 1, (x) => put({ x }))}
          {range('Dọc', bg.y ?? 50, 0, 100, 1, (y) => put({ y }))}
          {range('Phóng to', bg.scale ?? 1, 1, 3, 0.05, (scale) => put({ scale }))}
          {range('Độ sáng', bg.brightness ?? 1, 0.3, 1.7, 0.05, (brightness) => put({ brightness }))}
          {range('Độ rõ ảnh', bg.opacity ?? 1, 0, 1, 0.05, (opacity) => put({ opacity }))}
          {range('Làm mờ ảnh', bg.blur ?? 0, 0, 20, 1, (blur) => put({ blur }))}
          {color('Màu phủ', bg.overlayColor ?? '#000000', (overlayColor) => put({ overlayColor }))}
          {range('Độ phủ', bg.overlayOpacity ?? 0.3, 0, 1, 0.05, (overlayOpacity) => put({ overlayOpacity }))}
        </>
      )}
      {'background' in overrides && <button type="button" className="text-sm underline" onClick={() => { onAsset(null); onChange(unset(overrides, 'background')) }}>↺ Nền về kế thừa</button>}

      <fieldset className="space-y-2 border-t border-line pt-2">
        <legend className="text-sm font-semibold">Trang trí</legend>
        {Object.entries(PATTERNS).map(([preset, name]) => {
          const item = theme.decorations.find((d) => d.preset === preset)
          const others = theme.decorations.filter((d) => d.preset !== preset)
          const set = (patch: object | null) => onChange({ ...overrides, decorations: patch ? [...others, { preset, color: theme.colors.accent, opacity: 0.3, ...item, ...patch }] : others })
          return (
            <div key={preset} className={row}>
              <label className="flex flex-1 items-center gap-2"><input type="checkbox" checked={!!item} onChange={(e) => set(e.target.checked ? {} : null)} />{name}</label>
              {item && <input type="color" className="w-10" aria-label={`Màu ${name}`} value={item.color} onChange={(e) => set({ color: e.target.value })} />}
              {item && <input type="range" className="w-24" aria-label={`Độ đậm ${name}`} min={0.05} max={1} step={0.05} value={item.opacity} onChange={(e) => set({ opacity: Number(e.target.value) })} />}
            </div>
          )
        })}
        {'decorations' in overrides && <button type="button" className="text-sm underline" onClick={() => onChange(unset(overrides, 'decorations'))}>↺ Trang trí về kế thừa</button>}
      </fieldset>
    </>
  )
}
