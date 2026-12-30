import { describe, expect, it } from 'vitest'
import { contrast, DEFAULT_THEME, resolveTheme, sanitize } from './theme'

const themes = [{ id: 'light', tokens: { colors: { text: '#000000' }, frame: { fill: '#ffffff' } } }]
const level = (theme_id: string | null, theme_overrides: unknown = {}) => ({ theme_id, theme_overrides })

describe('theme', () => {
  it('cấp dưới ghi đè, giữ giá trị không đổi', () => {
    const t = resolveTheme([level(null, { colors: { accent: '#111111' } }), level(null), level(null, { colors: { text: '#222222' } })], themes)
    expect(t.colors).toMatchObject({ accent: '#111111', text: '#222222' })
  })
  it('theme ở cấp dưới thay toàn bộ cấp trên, tùy chỉnh riêng vẫn giữ', () => {
    const t = resolveTheme([level(null, { colors: { accent: '#111111' } }), level('light', { frame: { radius: 3 } })], themes)
    expect(t.colors.accent).toBe(DEFAULT_THEME.colors.accent)
    expect(t.frame).toMatchObject({ fill: '#ffffff', radius: 3 })
  })
  it('loại giá trị lạ', () => {
    expect(sanitize({ colors: { text: 'url(x)' }, frame: { radius: 999, constructor: 1 }, css: 'x' })).toEqual({ colors: {}, frame: {} })
  })
  it('tính tương phản', () => expect(contrast(DEFAULT_THEME)).toBeGreaterThan(4.5))
})

describe('nền ảnh', () => {
  const image = { background: { type: 'image', stops: ['#000000'], x: 20, scale: 9 } }
  it('lấy ảnh từ đúng cấp đặt nền và loại giá trị ngoài giới hạn', () => {
    const t = resolveTheme([{ theme_id: null, theme_overrides: image, background_asset_id: 'a' }, { theme_id: null, theme_overrides: {} }], [])
    expect(t.backgroundAsset).toBe('a')
    expect(t.background).toMatchObject({ x: 20 })
    expect(t.background.scale).toBeUndefined()
  })
})
