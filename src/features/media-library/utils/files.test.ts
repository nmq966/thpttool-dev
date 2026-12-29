import { describe, expect, it } from 'vitest'
import { validateFile } from './files'

describe('validateFile', () => {
  const file = (type: string, mb: number) => ({ name: 'x', type, size: mb * 1024 * 1024 })
  it('chặn SVG, file rỗng và file quá dung lượng', () => {
    expect(validateFile(file('image/svg+xml', 1))).toContain('định dạng')
    expect(validateFile(file('image/png', 0))).toContain('rỗng')
    expect(validateFile(file('image/png', 6))).toContain('5 MB')
  })
  it('nhận file hợp lệ', () => expect(validateFile(file('video/mp4', 50))).toBeNull())
})
