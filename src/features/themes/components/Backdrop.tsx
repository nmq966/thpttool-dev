import { useQuery } from '@tanstack/react-query'
import { signedUrl } from '@/features/media-library/services/media'
import { supabase } from '@/lib/supabase/client'
import { backgroundCss, type Theme } from '../utils/theme'

async function assetUrl(id: string) {
  const { data, error } = await supabase!.from('media_assets').select('storage_path').eq('id', id).single()
  if (error) throw new Error(error.message)
  return signedUrl(data.storage_path as string, 8 * 3600)
}

/** Lớp nền của slide; phần tử cha cần position relative/fixed và isolate */
export function Backdrop({ theme }: { theme: Theme }) {
  const bg = theme.background
  const id = bg.type === 'image' ? theme.backgroundAsset : null
  const url = useQuery({ queryKey: ['media', 'bg-url', id], queryFn: () => assetUrl(id!), enabled: !!id, staleTime: 7 * 3_600_000, refetchOnWindowFocus: false })
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" style={{ background: backgroundCss(theme) }}>
      {url.data && (
        <div className="absolute inset-0" style={{
          backgroundImage: `url("${url.data}")`, backgroundPosition: `${bg.x ?? 50}% ${bg.y ?? 50}%`,
          backgroundSize: bg.fit === 'tile' ? '25% auto' : (bg.fit ?? 'cover'), backgroundRepeat: bg.fit === 'tile' ? 'repeat' : 'no-repeat',
          opacity: bg.opacity ?? 1, filter: `brightness(${bg.brightness ?? 1}) blur(${bg.blur ?? 0}px)`, transform: `scale(${bg.scale ?? 1})`,
        }} />
      )}
      {id && <div className="absolute inset-0" style={{ background: bg.overlayColor ?? '#000000', opacity: bg.overlayOpacity ?? 0.3 }} />}
    </div>
  )
}
