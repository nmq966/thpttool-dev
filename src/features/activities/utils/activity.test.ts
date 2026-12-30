import { describe, expect, it } from 'vitest'
import { newQuestion, validate } from './activity'

describe('validate', () => {
  const q = { ...newQuestion(), prompt: 'P?', options: ['a', 'b'] }
  it('nhận hoạt động hợp lệ', () => expect(validate('T', [q, { ...newQuestion('wordcloud'), prompt: 'Từ?' }])).toBeNull())
  it('báo lỗi', () => {
    expect(validate('', [q])).toContain('tên')
    expect(validate('T', [])).toContain('ít nhất')
    expect(validate('T', [{ ...q, options: ['a', ''] }])).toContain('trống')
    expect(validate('T', [{ ...q, correct: 3 }])).toContain('đáp án')
  })
})
