import { describe, expect, it } from 'vitest'
import { keyToAction, step } from './keys'

describe('điều khiển trình chiếu', () => {
  it('nhận phím mũi tên, Space và bút trình chiếu', () => {
    expect([' ', 'ArrowRight', 'PageDown'].map(keyToAction)).toEqual(['next', 'next', 'next'])
    expect(keyToAction('F')).toBe('fullscreen')
    expect(keyToAction('a')).toBeUndefined()
  })
  it('không vượt quá slide đầu và cuối', () => {
    expect(step(0, 'prev', 3)).toBe(0)
    expect(step(2, 'next', 3)).toBe(2)
    expect(step(0, 'last', 3)).toBe(2)
    expect(step(0, 'next', 0)).toBe(0)
  })
})
