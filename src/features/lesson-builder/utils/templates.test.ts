import { describe, expect, it } from 'vitest'
import { arrange, newFrame, type Item } from './templates'

const item = (id: string, type: string, h = 10): Item => ({ id, type, frame: { x: 0, y: 0, w: 90, h } })

describe('templates', () => {
  it('xếp dọc không chồng nhau và không lòi khung', () => {
    const r = arrange('stack', [item('a', 'text'), item('b', 'image'), item('c', 'code', 20)])
    expect(r.b.y).toBeGreaterThanOrEqual(r.a.y + r.a.h)
    expect(r.c.y + r.c.h).toBeLessThanOrEqual(95.1)
  })
  it('chữ + hình chia hai bên', () => {
    const r = arrange('media', [item('a', 'text'), item('b', 'image')])
    expect(r.b.x).toBeGreaterThanOrEqual(r.a.x + r.a.w)
  })
  it('chia tối đa ba cột', () => {
    const r = arrange('columns', ['a', 'b', 'c', 'd'].map((id) => item(id, 'text')))
    expect(new Set(Object.values(r).map((f) => f.x)).size).toBe(3)
    expect(r.d.y).toBeGreaterThan(r.a.y)
  })
  it('block mới nằm dưới, hết chỗ thì ra giữa', () => {
    expect(newFrame('text', [{ x: 0, y: 5, w: 90, h: 20 }]).y).toBe(28)
    expect(newFrame('image', [{ x: 0, y: 5, w: 90, h: 80 }]).y).toBe(25)
  })
})
