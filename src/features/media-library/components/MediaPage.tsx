import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { createFolder, deleteAsset, deleteFolder, listAssets, listFolders, renameFolder, replaceFile, updateAsset, upload } from '../services/media'
import { formatSize, KINDS, TYPES } from '../utils/files'
import { Preview } from './Preview'

const field = 'min-h-10 rounded-lg border border-line bg-bg px-3 text-sm'
const link = 'text-sm underline disabled:opacity-50'

export function MediaPage() {
  const client = useQueryClient()
  const folders = useQuery({ queryKey: ['media', 'folders'], queryFn: listFolders })
  const assets = useQuery({ queryKey: ['media', 'assets'], queryFn: listAssets })
  const action = useMutation({ mutationFn: (run: () => Promise<unknown>) => run(), onSettled: () => client.invalidateQueries({ queryKey: ['media'] }) })
  const [folder, setFolder] = useState('')
  const [kind, setKind] = useState('')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<string>()

  const error = folders.error ?? assets.error
  if (error) return <Card role="alert"><p className="mb-3">⚠ Không tải được thư viện: {error.message}</p><Button onClick={() => { void folders.refetch(); void assets.refetch() }}>Thử lại</Button></Card>
  if (!folders.data || !assets.data) return <p className="text-muted">Đang tải…</p>

  const busy = action.isPending
  const run = action.mutate
  const current = folders.data.find((f) => f.id === folder)
  const shown = assets.data.filter((a) =>
    (!current || a.folder_id === current.id) && (!kind || TYPES[a.mime_type]?.kind === kind) && a.name.toLowerCase().includes(search.trim().toLowerCase()))
  const ask = (title: string, value: string, save: (v: string) => Promise<void>) => {
    const next = window.prompt(title, value)?.trim()
    if (next && next !== value) run(() => save(next))
  }
  const uploadAll = (files: File[]) => run(async () => {
    const failed: string[] = []
    for (const file of files) await upload(file, current?.id ?? null).catch((e: Error) => failed.push(e.message))
    if (failed.length) throw new Error(failed.join(' '))
  })

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="text-2xl font-semibold">Thư viện tài nguyên</h1>
      <Card className="space-y-3">
        <label className="block text-sm font-semibold">Tải lên {current ? `vào “${current.name}”` : ''}
          <input type="file" multiple disabled={busy} accept={Object.keys(TYPES).join(',')} className="mt-2 block w-full font-normal"
            onChange={(e) => { uploadAll([...(e.target.files ?? [])]); e.target.value = '' }} />
        </label>
        <p className="text-sm text-muted">Ảnh 5 MB, video MP4 50 MB, MP3 và PDF/Word/Excel 20 MB.</p>
        {busy && <p role="status" className="text-sm">Đang xử lý…</p>}
        {action.isError && <p role="alert" className="text-sm">⚠ {action.error.message}</p>}
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <select className={field} aria-label="Thư mục" value={current?.id ?? ''} onChange={(e) => setFolder(e.target.value)}>
          <option value="">Tất cả thư mục</option>
          {folders.data.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
        <select className={field} aria-label="Loại" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">Tất cả loại</option>
          {Object.entries(KINDS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
        </select>
        <input className={`${field} flex-1`} type="search" aria-label="Tìm theo tên" placeholder="Tìm theo tên" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button type="button" className={link} disabled={busy} onClick={() => ask('Tên thư mục mới', '', createFolder)}>+ Thư mục</button>
        {current && (
          <>
            <button type="button" className={link} disabled={busy} onClick={() => ask('Đổi tên thư mục', current.name, (v) => renameFolder(current.id, v))}>Đổi tên</button>
            <button type="button" className={link} disabled={busy} onClick={() => window.confirm(`Xóa thư mục “${current.name}”? Các file bên trong vẫn được giữ.`) && run(() => deleteFolder(current.id))}>Xóa thư mục</button>
          </>
        )}
      </div>

      {shown.length === 0 && <p className="text-muted">{assets.data.length ? 'Không có file phù hợp.' : 'Thư viện đang trống.'}</p>}
      {shown.map((a) => (
        <Card key={a.id} className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="mr-auto min-w-0 break-all">{a.name} <span className="text-sm text-muted">· {KINDS[TYPES[a.mime_type]?.kind ?? 'document']} · {formatSize(a.size_bytes)}{a.lesson_blocks[0]?.count ? ` · Đang dùng ở ${a.lesson_blocks[0].count} block` : ''}</span></span>
            <button type="button" className={`${link} text-brand`} aria-expanded={open === a.id} onClick={() => setOpen(open === a.id ? undefined : a.id)}>{open === a.id ? 'Đóng' : 'Xem'}</button>
            <button type="button" className={link} disabled={busy} onClick={() => ask('Đổi tên file', a.name, (name) => updateAsset(a.id, { name }))}>Đổi tên</button>
            <label className={`${link} cursor-pointer`}>Thay file
              <input type="file" className="sr-only" disabled={busy} accept={Object.keys(TYPES).join(',')}
                onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) run(() => replaceFile(a, file)) }} />
            </label>
            <select className={field} aria-label={`Chuyển ${a.name} sang thư mục`} disabled={busy} value={a.folder_id ?? ''}
              onChange={(e) => { const folder_id = e.target.value || null; run(() => updateAsset(a.id, { folder_id })) }}>
              <option value="">Không thư mục</option>
              {folders.data.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <button type="button" className={link} disabled={busy} onClick={() => window.confirm(`Xóa “${a.name}”?`) && run(() => deleteAsset(a))}>Xóa</button>
          </div>
          {open === a.id && <Preview asset={a} />}
        </Card>
      ))}
    </div>
  )
}
