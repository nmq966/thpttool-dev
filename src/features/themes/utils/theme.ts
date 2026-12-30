const HEX = /^#[0-9a-f]{6}$/i
const color = (v: unknown) => typeof v === 'string' && HEX.test(v)
const range = (min: number, max: number) => (v: unknown) => typeof v === 'number' && v >= min && v <= max
const oneOf = (...list: string[]) => (v: unknown) => typeof v === 'string' && list.includes(v)
const LEVEL = oneOf('off', 'sm', 'md', 'lg')
export const FONTS = { 'be-vietnam-pro': '"Be Vietnam Pro", system-ui, sans-serif', 'jetbrains-mono': '"JetBrains Mono", ui-monospace, monospace', lexend: '"Lexend", system-ui, sans-serif', nunito: '"Nunito", system-ui, sans-serif' }
const font = oneOf(...Object.keys(FONTS))

export interface Theme {
  colors: { text: string; heading: string; accent: string }
  typography: { heading: keyof typeof FONTS; body: keyof typeof FONTS; code: keyof typeof FONTS; scale: number; lineHeight: number }
  layout: { padding: number; gap: number; align: 'left' | 'center' }
  frame: { fill: string; opacity: number; radius: number; borderColor: string; borderWidth: number; shadow: string; blur: string; glow: string }
  background: { type: 'solid' | 'gradient'; angle: number; stops: string[] }
  decorations: { preset: 'orbs'; color: string; opacity: number }[]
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
  if (isObj(bg) && oneOf('solid', 'gradient')(bg.type) && Array.isArray(bg.stops) && bg.stops.length > 0 && bg.stops.length <= 4 && bg.stops.every(color))
    out.background = { type: bg.type, stops: bg.stops, angle: range(0, 360)(bg.angle) ? bg.angle : 135 }
  if (Array.isArray(input.decorations))
    out.decorations = input.decorations.filter((d) => isObj(d) && d.preset === 'orbs' && color(d.color) && range(0, 1)(d.opacity)).slice(0, 3)
  return out
}

/** Gộp theo nhóm; background và decorations thay cả khối */
function merge(base: Theme, patch: unknown): Theme {
  const next = { ...base } as unknown as Obj
  for (const [k, v] of Object.entries(sanitize(patch)))
    next[k] = k === 'background' || k === 'decorations' ? v : { ...(next[k] as Obj), ...(v as Obj) }
  return next as unknown as Theme
}

export interface Level { theme_id: string | null; theme_overrides: unknown }

/** levels theo thứ tự bài → section → slide */
export function resolveTheme(levels: Level[], themes: { id: string; tokens: unknown }[]): Theme {
  return levels.reduce((acc, level) => {
    const chosen = themes.find((t) => t.id === level.theme_id)
    return merge(chosen ? merge(DEFAULT_THEME, chosen.tokens) : acc, level.theme_overrides)
  }, DEFAULT_THEME)
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const luminance = (c: number[]) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** Tương phản thấp nhất giữa chữ và khung (pha với từng màu nền) */
export function contrast(t: Theme) {
  return Math.min(...t.background.stops.map((stop) => {
    const under = rgb(stop)
    const mixed = rgb(t.frame.fill).map((v, i) => v * t.frame.opacity + under[i] * (1 - t.frame.opacity))
    const [hi, lo] = [luminance(rgb(t.colors.text)), luminance(mixed)].sort((a, b) => b - a)
    return (hi + 0.05) / (lo + 0.05)
  }))
}

const alpha = (hex: string, a: number) => `rgba(${rgb(hex).join(',')},${a})`
export function backgroundCss(t: Theme) {
  const { type, stops, angle } = t.background
  const base = type === 'gradient' && stops.length > 1 ? `linear-gradient(${angle}deg, ${stops.join(', ')})` : `linear-gradient(${stops[0]}, ${stops[0]})`
  const orbs = t.decorations.map((d, i) => `radial-gradient(circle at ${i % 2 ? '12% 88%' : '88% 12%'}, ${alpha(d.color, d.opacity)}, transparent 40%)`)
  return [...orbs, base].join(', ')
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
