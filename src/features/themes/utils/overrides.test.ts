import { describe, expect, it } from 'vitest'
import { setValue, stable, unset } from './overrides'

describe('tùy chỉnh theme', () => {
  it('đặt và bỏ từng giá trị, không sửa bản gốc', () => {
    const a = setValue({}, 'colors', 'text', '#000000')
    const b = setValue(a, 'colors', 'accent', '#111111')
    expect(unset(b, 'colors', 'text')).toEqual({ colors: { accent: '#111111' } })
    expect(unset(a, 'colors', 'text')).toEqual({})
    expect(a).toEqual({ colors: { text: '#000000' } })
  })
  it('so sánh không phụ thuộc thứ tự khóa', () => expect(stable({ b: 1, a: [2] })).toBe(stable({ a: [2], b: 1 })))
})
