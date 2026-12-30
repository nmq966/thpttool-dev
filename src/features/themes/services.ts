import { supabase } from '@/lib/supabase/client'
import { ConflictError, type Snapshot } from '@/features/lesson-builder/utils/saver'
import { stable } from './utils/overrides'

export type LevelTable = 'lessons' | 'lesson_sections' | 'lesson_slides'

function check<T>({ data, error }: { data: T; error: { code: string; message: string } | null }) {
  if (error) throw new Error(error.code === '23503' ? 'Theme đang được dùng nên không xóa được.' : error.message)
  return data
}

export async function writeOverrides(table: LevelTable, id: string, text: string, base: Snapshot): Promise<string> {
  const update = async (version: string) =>
    check(await supabase!.from(table).update({ theme_overrides: JSON.parse(text) }).eq('id', id).eq('updated_at', version).select('updated_at'))?.[0]?.updated_at as string | undefined
  const saved = await update(base.version)
  if (saved) return saved
  const now = check(await supabase!.from(table).select('theme_overrides, updated_at').eq('id', id).single())!
  if (stable(now.theme_overrides) === base.text) {
    const retried = await update(now.updated_at as string)
    if (retried) return retried
  }
  throw new ConflictError()
}

export const createTheme = async (name: string, tokens: object, background_asset_id: string | null) =>
  (check(await supabase!.from('themes').insert({ name, tokens, background_asset_id }).select('id').single()) as { id: string }).id
export const updateTheme = async (id: string, row: { name?: string; tokens?: object; background_asset_id?: string | null }) => {
  check(await supabase!.from('themes').update(row).eq('id', id).select('id').single())
}
export const deleteTheme = async (id: string) => {
  check(await supabase!.from('themes').delete().eq('id', id).select('id').single())
}
export async function countUsage(id: string) {
  const counts = await Promise.all((['lessons', 'lesson_sections', 'lesson_slides'] as const).map(async (t) => {
    const { count, error } = await supabase!.from(t).select('id', { count: 'exact', head: true }).eq('theme_id', id)
    if (error) throw new Error(error.message)
    return count ?? 0
  }))
  return counts.reduce((a, b) => a + b, 0)
}
