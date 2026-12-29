import { supabase } from '@/lib/supabase/client'
import { TYPES, validateFile } from '../utils/files'

export interface Folder { id: string; name: string }
export interface Asset { id: string; folder_id: string | null; name: string; storage_path: string; mime_type: string; size_bytes: number }

function check<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message)
  return data
}
const bucket = () => supabase!.storage.from('media')

export const listFolders = async () => check(await supabase!.from('media_folders').select('id, name').order('name')) as Folder[]
export const listAssets = async () => check(await supabase!.from('media_assets')
  .select('id, folder_id, name, storage_path, mime_type, size_bytes').order('created_at', { ascending: false })) as Asset[]

export async function upload(file: File, folderId: string | null) {
  const invalid = validateFile(file)
  if (invalid) throw new Error(invalid)
  const path = `${crypto.randomUUID()}.${TYPES[file.type].ext}`
  check(await bucket().upload(path, file, { contentType: file.type }))
  const { error } = await supabase!.from('media_assets')
    .insert({ folder_id: folderId, name: file.name.slice(0, 200), storage_path: path, mime_type: file.type, size_bytes: file.size })
  if (error) {
    await bucket().remove([path]) // không để file mồ côi
    throw new Error(error.message)
  }
}

export const signedUrl = async (path: string) => check(await bucket().createSignedUrl(path, 3600))!.signedUrl

export const createFolder = async (name: string) => { check(await supabase!.from('media_folders').insert({ name })) }
export const renameFolder = async (id: string, name: string) => {
  check(await supabase!.from('media_folders').update({ name }).eq('id', id).select('id').single())
}
export const deleteFolder = async (id: string) => {
  check(await supabase!.from('media_folders').delete().eq('id', id).select('id').single())
}
export const updateAsset = async (id: string, row: { name?: string; folder_id?: string | null }) => {
  check(await supabase!.from('media_assets').update(row).eq('id', id).select('id').single())
}
/** Xóa metadata trước: database còn chặn được nếu file đang được dùng */
export async function deleteAsset(asset: Asset) {
  check(await supabase!.from('media_assets').delete().eq('id', asset.id).select('id').single())
  const { error } = await bucket().remove([asset.storage_path])
  if (error) throw new Error(`Đã xóa khỏi thư viện nhưng chưa xóa được file: ${error.message}`)
}
