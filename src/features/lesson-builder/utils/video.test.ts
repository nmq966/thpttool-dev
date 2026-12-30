import { describe, expect, it } from 'vitest'
import { parseVideo } from './video'

describe('parseVideo', () => {
  it('nhận các dạng link YouTube và .mp4', () => {
    for (const u of ['https://www.youtube.com/watch?v=abcdefghijk', 'https://youtu.be/abcdefghijk', 'https://youtube.com/shorts/abcdefghijk'])
      expect(parseVideo(u)?.kind).toBe('youtube')
    expect(parseVideo('https://x.vn/a.mp4?t=1')?.kind).toBe('file')
    expect(parseVideo('https://drive.google.com/file/d/1')?.kind).toBe('link')
  })
  it('loại link không an toàn', () => {
    expect(parseVideo('javascript:alert(1)')).toBeNull()
    expect(parseVideo('http://x.vn/a.mp4')).toBeNull()
  })
})
