import { describe, expect, it } from 'vitest'
import { drag, parseFrame } from './frame'
import { History } from './history'

const box = { x: 20, y: 20, w: 30, h: 20 }

describe('frame', () => {
  it('loại dữ liệu sai và ép về trong khung', () => {
    expect(parseFrame(null)).toBeNull()
    expect(parseFrame({ x: '1', y: 0, w: 10, h: 10 })).toBeNull()
    expect(parseFrame({ x: -5, y: 200, w: 500, h: 10 })).toEqual({ x: 0, y: 100, w: 100, h: 10 })
  })
  it('hít vào giữa slide khi kéo gần', () => {
    const { frame, guides } = drag(box, 'move', 14.5, 0, [])
    expect(frame.x).toBe(35)
    expect(guides.x).toBe(50)
    expect(drag(box, 'move', 14.5, 0, [], { snap: false }).frame.x).toBe(34.5)
  })
  it('không kéo ra ngoài khung', () => {
    expect(drag(box, 'move', 90, -90, []).frame).toMatchObject({ x: 70, y: 0 })
  })
  it('đổi cỡ giữ cạnh đối diện; kéo góc chữ thì phóng cả chữ', () => {
    expect(drag(box, 'nw', -10, -10, []).frame).toEqual({ x: 10, y: 10, w: 40, h: 30 })
    expect(drag(box, 'se', 30, 0, [], { scale: true }).frame).toMatchObject({ w: 60, h: 40, fs: 5.2 })
  })
})

describe('history', () => {
  it('hoàn tác, làm lại và gộp các lần nhích liên tiếp', () => {
    let value = 2
    const history = new History(() => 1000)
    const set = (v: number) => () => { value = v }
    history.push({ undo: set(0), redo: set(1), group: 'a' })
    history.push({ undo: set(1), redo: set(2), group: 'a' })
    history.undo()
    expect(value).toBe(0)
    expect(history.canUndo).toBe(false)
    history.redo()
    expect(value).toBe(2)
  })
  it('đi theo id mới', () => {
    const history = new History()
    history.rename('a', 'b')
    history.rename('b', 'c')
    expect(history.resolve('a')).toBe('c')
  })
})
