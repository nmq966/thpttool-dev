export type Video = { kind: 'youtube' | 'file' | 'link'; src: string }

/** Chỉ nhận https. YouTube nhúng được, .mp4 phát trực tiếp, còn lại là link mở ngoài. */
export function parseVideo(input: string): Video | null {
  let url: URL
  try { url = new URL(input.trim()) } catch { return null }
  if (url.protocol !== 'https:') return null
  const host = url.hostname.replace(/^(www|m)\./, '')
  const id = host === 'youtu.be' ? url.pathname.slice(1)
    : host === 'youtube.com' ? url.searchParams.get('v') ?? url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1] : undefined
  if (id && /^[\w-]{11}$/.test(id)) return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/${id}` }
  return { kind: url.pathname.toLowerCase().endsWith('.mp4') ? 'file' : 'link', src: url.href }
}
