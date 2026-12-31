import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Preview } from '@/features/media-library/components/Preview'
import { listAssets, upload } from '@/features/media-library/services/media'
import { TYPES } from '@/features/media-library/utils/files'

export function ImagePicker({ value, onChange }: { value?: string | null; onChange: (id: string | null) => void }) {
  const client = useQueryClient()
  const assets = useQuery({ queryKey: ['media', 'assets'], queryFn: listAssets })
  const add = useMutation({ mutationFn: (file: File) => upload(file, null), onSuccess: async (id) => { await client.invalidateQueries({ queryKey: ['media'] }); onChange(id) } })
  const images = assets.data?.filter((a) => TYPES[a.mime_type]?.kind === 'image') ?? []
  const current = images.find((a) => a.id === value)
  return (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <select className="min-h-10 rounded-lg border border-line bg-bg px-3" aria-label="Ảnh câu hỏi" value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
          <option value="">Không có ảnh</option>
          {images.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <label>Tải ảnh <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={add.isPending}
          onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) add.mutate(file) }} /></label>
      </div>
      {(add.error ?? assets.error) && <p role="alert">⚠ {(add.error ?? assets.error)!.message}</p>}
      {current && <Preview asset={current} />}
    </div>
  )
}
