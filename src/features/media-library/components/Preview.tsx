import { useQuery } from '@tanstack/react-query'
import { signedUrl, type Asset } from '../services/media'
import { TYPES } from '../utils/files'

export function Preview({ asset }: { asset: Asset }) {
  const url = useQuery({ queryKey: ['media', 'url', asset.storage_path], queryFn: () => signedUrl(asset.storage_path), staleTime: 30 * 60_000, gcTime: 30 * 60_000 })
  if (url.isError) return <p role="alert" className="text-sm">⚠ Không xem được: {url.error.message}</p>
  if (!url.data) return <p className="text-sm text-muted">Đang tải…</p>
  const kind = TYPES[asset.mime_type]?.kind
  if (kind === 'image') return <img src={url.data} alt={asset.name} className="max-h-96 max-w-full rounded-lg" />
  if (kind === 'video') return <video src={url.data} controls className="max-h-96 max-w-full rounded-lg" />
  if (kind === 'audio') return <audio src={url.data} controls className="w-full" />
  if (asset.mime_type === 'application/pdf') return <iframe src={url.data} title={asset.name} className="h-96 w-full rounded-lg border border-line" />
  return <a href={url.data} className="text-sm text-brand underline">Tải về để xem</a>
}
