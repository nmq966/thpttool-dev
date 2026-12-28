import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkConnection } from './connection'

const respond = (status: number) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status })))

describe('checkConnection', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('thành công khi Supabase trả 200', async () => {
    respond(200)
    await expect(checkConnection()).resolves.toBe(true)
  })

  it('báo lỗi kèm mã trạng thái', async () => {
    respond(401)
    await expect(checkConnection()).rejects.toThrow('401')
  })
})
