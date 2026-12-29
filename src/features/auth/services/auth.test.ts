import { describe, expect, it } from 'vitest'
import { toMessage } from './auth'

describe('toMessage', () => {
  it('dịch lỗi sai thông tin đăng nhập', () => {
    expect(toMessage('invalid_credentials', 'x')).toBe('Email hoặc mật khẩu không đúng.')
  })
  it('giữ chi tiết của lỗi khác', () => {
    expect(toMessage(undefined, 'Failed to fetch')).toContain('Failed to fetch')
  })
})
