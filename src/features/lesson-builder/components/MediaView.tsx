import { useQuery } from '@tanstack/react-query'
import { signedUrl } from '@/features/media-library/services/media'
import type { Block } from '../services/builder'
import { parseVideo } from '../utils/video'

const HOURS = 8

export function MediaView({ block }: { block: Block }) {
  const path = block.media_assets?.storage_path
  const file = useQuery({
    queryKey: ['media', 'slide-url', path], queryFn: () => signedUrl(path!, HOURS * 3600),
    enabled: !!path, staleTime: (HOURS - 1) * 3_600_000, refetchOnWindowFocus: false,
  })
  const video = !path && block.content.url ? parseVideo(block.content.url) : null
  const note = (text: string) => <p className="min-w-0 opacity-70">{text}</p>

  if (video?.kind === 'youtube') return <iframe src={video.src} title="Video YouTube" allow="fullscreen; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="rounded-lg" />
  if (video?.kind === 'link') return <p className="min-w-0"><a href={video.src} target="_blank" rel="noreferrer" className="underline">▶ Mở video</a></p>
  if (file.isError) return <p className="min-w-0">⚠ Không tải được tệp. <button type="button" className="underline" onClick={() => void file.refetch()}>Thử lại</button></p>
  const src = video?.src ?? file.data
  if (!src) return note(path ? 'Đang tải…' : 'Chưa chọn nội dung.')
  if (block.type === 'image') return <img src={src} alt={block.media_assets?.name} className="object-contain" />
  if (block.type === 'audio') return <audio src={src} controls className="w-full" />
  return <video src={src} controls className="object-contain" />
}
