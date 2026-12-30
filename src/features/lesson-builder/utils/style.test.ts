import { describe, expect, it } from 'vitest'
import { parseStyle, styleCss } from './style'

describe('style block', () => {
  it('loại giá trị lạ', () => {
    expect(parseStyle({ bold: 'x', color: 'url(a)', size: 9, align: 'justify', css: 1 })).toEqual({})
  })
  it('giữ giá trị hợp lệ và nhân cỡ chữ gốc', () => {
    expect(styleCss({ italic: true, size: 1.5 }, 0.8)).toMatchObject({ fontStyle: 'italic', fontSize: '1.2000000000000002em' })
  })
})
