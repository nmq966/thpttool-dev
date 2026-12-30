export interface BlockStyle { bold?: boolean; italic?: boolean; color?: string; size?: number; align?: 'left' | 'center' | 'right' }

/** Chỉ nhận giá trị trong danh sách cho phép */
export function parseStyle(input: unknown): BlockStyle {
  const s = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const out: BlockStyle = {}
  if (s.bold === true) out.bold = true
  if (s.italic === true) out.italic = true
  if (typeof s.color === 'string' && /^#[0-9a-f]{6}$/i.test(s.color)) out.color = s.color
  if (typeof s.size === 'number' && s.size >= 0.6 && s.size <= 2) out.size = s.size
  if (s.align === 'left' || s.align === 'center' || s.align === 'right') out.align = s.align
  return out
}

export function styleCss(input: unknown, baseEm = 1) {
  const s = parseStyle(input)
  return {
    fontWeight: s.bold ? 700 : undefined, fontStyle: s.italic ? 'italic' : undefined, color: s.color,
    fontSize: `${baseEm * (s.size ?? 1)}em`, textAlign: s.align,
  }
}
