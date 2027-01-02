import { useQuery } from '@tanstack/react-query'
import { Music, Video } from 'lucide-react'
import { signedUrl, type Asset } from '@/features/media-library/services/media'
import { TYPES } from '@/features/media-library/utils/files'

export function MediaThumb({ asset }: { asset: Asset }) {
  const image = TYPES[asset.mime_type]?.kind === 'image'
  const url = useQuery({ queryKey: ['media', 'url', asset.storage_path], queryFn: () => signedUrl(asset.storage_path), enabled: image, staleTime: 30 * 60_000, gcTime: 30 * 60_000 })
  const Icon = TYPES[asset.mime_type]?.kind === 'audio' ? Music : Video
  return (
    <span className="block space-y-1">
      <span className="grid aspect-video place-items-center overflow-hidden rounded-md bg-bg">
        {image ? url.data && <img src={url.data} alt="" className="size-full object-cover" /> : <Icon size={20} />}
      </span>
      <span className="block truncate text-xs">{asset.name}</span>
    </span>
  )
}
