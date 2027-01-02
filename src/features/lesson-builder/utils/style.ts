import { FONTS } from '@/features/themes/utils/theme'

export interface BlockStyle {
  bold?: boolean; italic?: boolean; color?: string; size?: number; align?: 'left' | 'center' | 'right'; font?: keyof typeof FONTS; lineHeight?: number
  bg?: string; bgOpacity?: number; border?: string; borderWidth?: number; radius?: number
}

const isColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
const inRange = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && v >= min && v <= max

/** Chỉ nhận giá trị trong danh sách cho phép */
export function parseStyle(input: unknown): BlockStyle {
  const s = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const out: BlockStyle = {}
  if (s.bold === true) out.bold = true
  if (s.italic === true) out.italic = true
  if (isColor(s.color)) out.color = s.color
  if (inRange(s.size, 0.6, 2)) out.size = s.size
  if (s.align === 'left' || s.align === 'center' || s.align === 'right') out.align = s.align
  if (typeof s.font === 'string' && Object.hasOwn(FONTS, s.font)) out.font = s.font as keyof typeof FONTS
  if (inRange(s.lineHeight, 1, 2)) out.lineHeight = s.lineHeight
  if (isColor(s.bg)) out.bg = s.bg
  if (inRange(s.bgOpacity, 0, 1)) out.bgOpacity = s.bgOpacity
  if (isColor(s.border)) out.border = s.border
  if (inRange(s.borderWidth, 1, 6)) out.borderWidth = s.borderWidth
  if (inRange(s.radius, 0, 5)) out.radius = s.radius
  return out
}

/** Nền, viền, bo góc của block. Chỉ trả khóa đã đặt để không ghi đè kiểu mặc định. */
export function boxCss(input: unknown) {
  const s = parseStyle(input)
  const alpha = Math.round((s.bgOpacity ?? 1) * 255).toString(16).padStart(2, '0')
  return {
    ...(s.bg && { backgroundColor: s.bg + alpha }),
    ...(s.border && { border: `${s.borderWidth ?? 2}px solid ${s.border}` }),
    ...(s.radius !== undefined && { borderRadius: `${s.radius}cqw` }),
    ...((s.bg || s.border) && { padding: '0.5em' }),
  }
}

export function styleCss(input: unknown, baseEm = 1) {
  const s = parseStyle(input)
  return {
    fontWeight: s.bold ? 700 : undefined, fontStyle: s.italic ? 'italic' : undefined, color: s.color,
    fontSize: `${baseEm * (s.size ?? 1)}em`, textAlign: s.align,
    ...(s.font && { fontFamily: FONTS[s.font] }),
    ...(s.lineHeight && { lineHeight: s.lineHeight }),
    ...boxCss(s),
  }
}
