import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ConflictError, Saver } from './saver'

const start = { text: 'a', version: '2026-01-01T00:00:00Z' }
const noop = () => {}

describe('Saver', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('chỉ lưu một lần sau khi ngừng gõ', async () => {
    const write = vi.fn().mockResolvedValue('v2')
    const s = new Saver(start, write, noop)
    s.change('ab'); s.change('abc')
    await vi.advanceTimersByTimeAsync(1000)
    expect(write).toHaveBeenCalledTimes(1)
    expect(s.status).toBe('saved')
  })

  it('gõ trong lúc đang lưu thì lưu tiếp, không ghi chồng', async () => {
    let done!: (v: string) => void
    const write = vi.fn().mockImplementationOnce(() => new Promise<string>((r) => { done = r })).mockResolvedValue('v3')
    const s = new Saver(start, write, noop)
    s.change('b'); const flushing = s.flush()
    s.change('c'); void s.flush()
    expect(write).toHaveBeenCalledTimes(1)
    done('v2'); await flushing
    expect(write).toHaveBeenLastCalledWith('c', { text: 'b', version: 'v2' })
  })

  it('lỗi thì không báo đã lưu, lưu lại được', async () => {
    const write = vi.fn().mockRejectedValueOnce(new Error('mất mạng')).mockResolvedValue('v2')
    const s = new Saver(start, write, noop)
    s.change('b'); await s.flush()
    expect(s.status).toBe('error')
    await s.flush()
    expect(s.status).toBe('saved')
  })

  it('xung đột thì dừng, không ghi đè', async () => {
    const write = vi.fn().mockRejectedValue(new ConflictError())
    const s = new Saver(start, write, noop)
    s.change('b'); await s.flush()
    s.change('c'); await s.flush()
    expect(write).toHaveBeenCalledTimes(1)
    expect(s.status).toBe('conflict')
  })
})
