import { supabase } from '@/lib/supabase/client'
import type { Level } from '@/features/themes/utils/theme'
import { stable } from '@/features/themes/utils/overrides'
import { ConflictError, type Snapshot } from '../utils/saver'

export interface Block { id: string; type: 'text' | 'code' | 'image' | 'video' | 'audio' | 'activity'; content: { text?: string; url?: string; title?: string; source_id?: string; questions?: unknown[] }; asset_id: string | null; style?: unknown; frame?: unknown; media_assets: { name: string; storage_path: string } | null; position: number; updated_at: string }
export interface Slide extends Level { updated_at: string; id: string; layout: string; position: number; lesson_blocks: Block[] }
export interface Section extends Level { updated_at: string; id: string; title: string; position: number; lesson_slides: Slide[] }
export interface LessonTree extends Level { updated_at: string; title: string; number: number; lesson_sections: Section[] }
export const LAYOUTS: Record<string, { label: string; className: string }> = {
  default: { label: 'Một cột', className: 'flex flex-col' },
  columns: { label: 'Hai cột', className: 'grid auto-rows-max content-start md:grid-cols-2' },
  center: { label: 'Canh giữa', className: 'flex flex-col justify-center-safe text-center' },
}
export type Table = 'lessons' | 'lesson_sections' | 'lesson_slides' | 'lesson_blocks'

function check<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message)
  return data
}
const sort = <T extends { position: number }>(list: T[]) => list.sort((a, b) => a.position - b.position)

export async function getLesson(id: string) {
  const lesson = check(await supabase!.from('lessons')
    .select('title, number, updated_at, theme_id, theme_overrides, background_asset_id, lesson_sections(id, title, position, updated_at, theme_id, theme_overrides, background_asset_id, lesson_slides(id, layout, position, updated_at, theme_id, theme_overrides, background_asset_id, lesson_blocks(id, type, content, position, updated_at, style, frame, asset_id, media_assets(name, storage_path))))')
    .eq('id', id).single()) as unknown as LessonTree
  sort(lesson.lesson_sections).forEach((s) => sort(s.lesson_slides).forEach((sl) => sort(sl.lesson_blocks)))
  return lesson
}

export async function writeBlock(id: string, text: string, base: Snapshot): Promise<string> {
  const update = async (version: string) =>
    check(await supabase!.from('lesson_blocks').update({ content: { text } }).eq('id', id).eq('updated_at', version).select('updated_at'))?.[0]?.updated_at as string | undefined
  const saved = await update(base.version)
  if (saved) return saved
  // updated_at cũng đổi khi sắp xếp: chỉ là xung đột nếu nội dung trên server đã khác
  const now = check(await supabase!.from('lesson_blocks').select('content, updated_at').eq('id', id).single())!
  if ((now.content as Block['content']).text === base.text) {
    const retried = await update(now.updated_at as string)
    if (retried) return retried
  }
  throw new ConflictError()
}

export async function writeStyle(id: string, text: string, base: Snapshot): Promise<string> {
  const update = async (version: string) =>
    check(await supabase!.from('lesson_blocks').update({ style: JSON.parse(text) }).eq('id', id).eq('updated_at', version).select('updated_at'))?.[0]?.updated_at as string | undefined
  const saved = await update(base.version)
  if (saved) return saved
  const now = check(await supabase!.from('lesson_blocks').select('style, updated_at').eq('id', id).single())!
  if (stable(now.style) === base.text) {
    const retried = await update(now.updated_at as string)
    if (retried) return retried
  }
  throw new ConflictError()
}

export const insertRow = async (table: Table, row: object) =>
  (check(await supabase!.from(table).insert(row).select('id').single()) as { id: string }).id
export const updateRow = async (table: Table, id: string, row: object) => {
  check(await supabase!.from(table).update(row).eq('id', id).select('id').single())
}
export const removeRow = async (table: Table, id: string) => {
  check(await supabase!.from(table).delete().eq('id', id).select('id').single())
}
/** Đổi chỗ với phần tử liền kề rồi đánh lại position */
export async function move(table: Table, list: { id: string; position: number }[], index: number, step: -1 | 1) {
  const next = [...list]
  ;[next[index], next[index + step]] = [next[index + step], next[index]]
  await Promise.all(next.map((item, position) => (item.position === position ? null : updateRow(table, item.id, { position }))))
}
export const nextPosition = (list: { position: number }[]) => Math.max(-1, ...list.map((i) => i.position)) + 1
