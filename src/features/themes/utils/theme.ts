const HEX = /^#[0-9a-f]{6}$/i
const color = (v: unknown) => typeof v === 'string' && HEX.test(v)
const range = (min: number, max: number) => (v: unknown) => typeof v === 'number' && v >= min && v <= max
const oneOf = (...list: string[]) => (v: unknown) => typeof v === 'string' && list.includes(v)
const LEVEL = oneOf('off', 'sm', 'md', 'lg')
export const FONTS = { 'be-vietnam-pro': '"Be Vietnam Pro", system-ui, sans-serif', 'jetbrains-mono': '"JetBrains Mono", ui-monospace, monospace', lexend: '"Lexend", system-ui, sans-serif', nunito: '"Nunito", system-ui, sans-serif' }
const font = oneOf(...Object.keys(FONTS))

export const PATTERNS = { orbs: 'Đốm sáng', grid: 'Lưới', dots: 'Chấm bi' }
export const PRESETS: Record<string, { name: string; stops: string[]; css: string }> = {
  aurora: { name: 'Cực quang', stops: ['#0b1026', '#123b4a'], css: 'radial-gradient(ellipse at 20% 0%, #1fbf9a88, transparent 55%), radial-gradient(ellipse at 80% 10%, #6a5cff88, transparent 55%), linear-gradient(#0b1026, #123b4a)' },
  sunset: { name: 'Hoàng hôn', stops: ['#2a1040', '#7a2e3a'], css: 'linear-gradient(180deg, #2a1040, #7a2e3a)' },
  stripes: { name: 'Sọc chéo', stops: ['#14172e', '#1c2040'], css: 'repeating-linear-gradient(45deg, #14172e 0 24px, #1c2040 24px 48px)' },
}
const IMAGE_RULES: Record<string, (v: unknown) => boolean> = {
  preset: (v) => typeof v === 'string' && Object.hasOwn(PRESETS, v), fit: (v) => v === 'cover' || v === 'contain' || v === 'tile',
  x: (v) => range(0, 100)(v), y: (v) => range(0, 100)(v), scale: (v) => range(1, 3)(v), brightness: (v) => range(0.3, 1.7)(v),
  opacity: (v) => range(0, 1)(v), blur: (v) => range(0, 20)(v), overlayColor: (v) => color(v), overlayOpacity: (v) => range(0, 1)(v),
}

export interface Theme {
  colors: { text: string; heading: string; accent: string }
  typography: { heading: keyof typeof FONTS; body: keyof typeof FONTS; code: keyof typeof FONTS; scale: number; lineHeight: number }
  layout: { padding: number; gap: number; align: 'left' | 'center' }
  frame: { fill: string; opacity: number; radius: number; borderColor: string; borderWidth: number; shadow: string; blur: string; glow: string }
  background: {
    type: 'solid' | 'gradient' | 'preset' | 'image'; angle: number; stops: string[]; preset?: string
    fit?: 'cover' | 'contain' | 'tile'; x?: number; y?: number; scale?: number; brightness?: number; opacity?: number; blur?: number
    overlayColor?: string; overlayOpacity?: number
  }
  decorations: { preset: keyof typeof PATTERNS; color: string; opacity: number }[]
  /** Lấy từ cột background_asset_id của đúng cấp đặt nền, không nằm trong tokens */
  backgroundAsset?: string | null
}

export const DEFAULT_THEME: Theme = {
  colors: { text: '#eef0ff', heading: '#ffffff', accent: '#9a90ff' },
  typography: { heading: 'be-vietnam-pro', body: 'be-vietnam-pro', code: 'jetbrains-mono', scale: 1, lineHeight: 1.35 },
  layout: { padding: 4, gap: 2, align: 'left' },
  frame: { fill: '#1a1d3d', opacity: 0.75, radius: 1.2, borderColor: '#2f335c', borderWidth: 1, shadow: 'md', blur: 'sm', glow: 'off' },
  background: { type: 'gradient', angle: 135, stops: ['#10122a', '#2b2766'] },
  decorations: [],
}

const RULES: Record<string, Record<string, (v: unknown) => boolean>> = {
  colors: { text: color, heading: color, accent: color },
  typography: { heading: font, body: font, code: font, scale: range(0.7, 1.6), lineHeight: range(1, 2) },
  layout: { padding: range(0, 10), gap: range(0, 8), align: oneOf('left', 'center') },
  frame: { fill: color, opacity: range(0, 1), radius: range(0, 5), borderColor: color, borderWidth: range(0, 6), shadow: LEVEL, blur: LEVEL, glow: LEVEL },
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Chỉ giữ giá trị nằm trong danh sách cho phép, không nhận CSS tự do */
export function sanitize(input: unknown): Obj {
  const out: Obj = {}
  if (!isObj(input)) return out
  for (const [group, rules] of Object.entries(RULES)) {
    const src = input[group]
    if (isObj(src)) out[group] = Object.fromEntries(Object.entries(src).filter(([k, v]) => Object.hasOwn(rules, k) && rules[k](v)))
  }
  const bg = input.background
  if (isObj(bg) && oneOf('solid', 'gradient', 'preset', 'image')(bg.type) && Array.isArray(bg.stops) && bg.stops.length > 0 && bg.stops.length <= 4 && bg.stops.every(color))
    out.background = {
      ...Object.fromEntries(Object.entries(bg).filter(([k, v]) => Object.hasOwn(IMAGE_RULES, k) && IMAGE_RULES[k](v))),
      type: bg.type, stops: bg.stops, angle: range(0, 360)(bg.angle) ? bg.angle : 135,
    }
  if (Array.isArray(input.decorations))
    out.decorations = input.decorations.filter((d) => isObj(d) && Object.hasOwn(PATTERNS, String(d.preset)) && color(d.color) && range(0, 1)(d.opacity)).slice(0, 3)
  return out
}

/** Gộp theo nhóm; background và decorations thay cả khối */
function merge(base: Theme, patch: unknown, asset?: string | null): Theme {
  const next = { ...base } as unknown as Obj
  for (const [k, v] of Object.entries(sanitize(patch)))
    next[k] = k === 'background' || k === 'decorations' ? v : { ...(next[k] as Obj), ...(v as Obj) }
  if ('background' in sanitize(patch)) next.backgroundAsset = asset ?? null
  return next as unknown as Theme
}

export interface Level { theme_id: string | null; theme_overrides: unknown; background_asset_id?: string | null }

/** levels theo thứ tự bài → section → slide */
export function resolveTheme(levels: Level[], themes: { id: string; tokens: unknown; background_asset_id?: string | null }[]): Theme {
  return levels.reduce((acc, level) => {
    const chosen = themes.find((t) => t.id === level.theme_id)
    return merge(chosen ? merge(DEFAULT_THEME, chosen.tokens, chosen.background_asset_id) : acc, level.theme_overrides, level.background_asset_id)
  }, DEFAULT_THEME)
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const luminance = (c: number[]) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** Tương phản thấp nhất giữa chữ và khung (pha với từng màu nền) */
export function contrast(t: Theme) {
  const stops = t.background.type === 'image' ? [t.background.overlayColor ?? '#000000'] : t.background.stops
  return Math.min(...stops.map((stop) => {
    const under = rgb(stop)
    const mixed = rgb(t.frame.fill).map((v, i) => v * t.frame.opacity + under[i] * (1 - t.frame.opacity))
    const [hi, lo] = [luminance(rgb(t.colors.text)), luminance(mixed)].sort((a, b) => b - a)
    return (hi + 0.05) / (lo + 0.05)
  }))
}

const alpha = (hex: string, a: number) => `rgba(${rgb(hex).join(',')},${a})`
export function backgroundCss(t: Theme) {
  const { type, stops, angle, preset } = t.background
  const flat = `linear-gradient(${stops[0]}, ${stops[0]})`
  const base = type === 'preset' ? (PRESETS[preset ?? 'aurora'] ?? PRESETS.aurora).css
    : type === 'gradient' && stops.length > 1 ? `linear-gradient(${angle}deg, ${stops.join(', ')})` : flat
  const layers = t.decorations.map((d, i) => {
    const c = alpha(d.color, d.opacity)
    if (d.preset === 'grid') return `repeating-linear-gradient(0deg, ${c} 0 1px, transparent 1px 40px), repeating-linear-gradient(90deg, ${c} 0 1px, transparent 1px 40px)`
    if (d.preset === 'dots') return `repeating-radial-gradient(circle at 0 0, ${c} 0 2px, transparent 3px 28px)`
    return `radial-gradient(circle at ${i % 2 ? '12% 88%' : '88% 12%'}, ${c}, transparent 40%)`
  })
  return [...layers, base].join(', ')
}
export function frameCss(t: Theme) {
  const f = t.frame
  const size = { off: 0, sm: 1, md: 2, lg: 3 } as Record<string, number>
  return {
    background: alpha(f.fill, f.opacity),
    border: `${f.borderWidth}px solid ${f.borderColor}`,
    borderRadius: `${f.radius}cqw`,
    backdropFilter: size[f.blur] ? `blur(${size[f.blur] * 6}px)` : undefined,
    boxShadow: [size[f.shadow] && `0 ${size[f.shadow]}cqw ${size[f.shadow] * 2}cqw rgba(0,0,0,.3)`, size[f.glow] && `0 0 ${size[f.glow] * 2}cqw ${alpha(t.colors.accent, 0.5)}`].filter(Boolean).join(', ') || undefined,
  }
}
