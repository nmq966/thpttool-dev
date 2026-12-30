import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { listAssets, upload } from '@/features/media-library/services/media'
import { TYPES } from '@/features/media-library/utils/files'
import { updateRow, type Block } from '../services/builder'
import { parseVideo } from '../utils/video'

const field = 'min-h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm'

export function MediaBlockEditor({ block, onSaved }: { block: Block; onSaved: () => Promise<unknown> }) {
  const client = useQueryClient()
  const assets = useQuery({ queryKey: ['media', 'assets'], queryFn: listAssets })
  const [url, setUrl] = useState(block.content.url ?? '')
  const save = useMutation({
    mutationFn: async (get: () => Promise<object> | object) => updateRow('lesson_blocks', block.id, await get()),
    onSettled: async () => { await client.invalidateQueries({ queryKey: ['media'] }); await onSaved() },
  })
  const options = assets.data?.filter((a) => TYPES[a.mime_type]?.kind === block.type) ?? []
  const accept = Object.keys(TYPES).filter((t) => TYPES[t].kind === block.type).join(',')
  const invalid = url.trim() !== '' && !parseVideo(url)

  return (
    <div className="space-y-2 rounded-lg border border-line p-3">
      <label className="block text-sm">Chọn từ thư viện
        <select className={field} disabled={save.isPending} value={block.asset_id ?? ''}
          onChange={(e) => { const asset_id = e.target.value || null; setUrl(''); save.mutate(() => ({ asset_id, content: {} })) }}>
          <option value="">— Chưa chọn —</option>
          {options.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </label>
      <label className="block text-sm">Hoặc tải lên
        <input type="file" className="block w-full" accept={accept} disabled={save.isPending}
          onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) save.mutate(async () => ({ asset_id: await upload(file, null), content: {} })) }} />
      </label>
      {block.type === 'video' && (
        <label className="block text-sm">Hoặc dán link (YouTube, .mp4)
          <input className={field} type="url" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)}
            onBlur={() => !invalid && url.trim() !== (block.content.url ?? '') && save.mutate(() => ({ asset_id: null, content: url.trim() ? { url: url.trim() } : {} }))} />
        </label>
      )}
      {invalid && <p role="alert" className="text-sm">⚠ Link phải bắt đầu bằng https://</p>}
      {save.isPending && <p role="status" className="text-sm">Đang lưu…</p>}
      {(save.error ?? assets.error) && <p role="alert" className="text-sm">⚠ {(save.error ?? assets.error)!.message}</p>}
    </div>
  )
}
