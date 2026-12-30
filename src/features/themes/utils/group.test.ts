import { describe, expect, it } from 'vitest'
import { groupVisual } from './group'

describe('groupVisual', () => {
  it('chỉ gộp ảnh, video liền nhau và giữ thứ tự', () => {
    const rows = groupVisual(['code', 'image', 'video', 'audio', 'image'].map((type) => ({ type })))
    expect(rows.map((r) => r.map((b) => b.type))).toEqual([['code'], ['image', 'video'], ['audio'], ['image']])
  })
})
