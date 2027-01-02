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
  const memory = () => {
    const data = new Map<string, string>()
    return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v) } }
  }
  const text = (before: string, after: string) => ({ kind: 'text' as const, slide: 's', block: 'a', before, after, group: 'g' })
  it('gộp các bước liên tiếp và còn nguyên sau khi tải lại', () => {
    const store = memory()
    const first = new History('k', () => 1000, () => store)
    first.push(text('0', '1'))
    first.push(text('1', '2'))
    first.rename('a', 'b')
    first.rename('b', 'c')
    const again = new History('k', () => 5000, () => store)
    expect(again.resolve('a')).toBe('c')
    expect(again.undo()).toMatchObject({ before: '0', after: '2' })
    expect(again.canUndo).toBe(false)
    expect(again.redo()).toMatchObject({ after: '2' })
  })
  it('bỏ qua dữ liệu hỏng', () => {
    const store = memory()
    store.setItem('k', '{oops')
    expect(new History('k', Date.now, () => store).canUndo).toBe(false)
  })
})
