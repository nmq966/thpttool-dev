import { supabase } from '@/lib/supabase/client'

export interface Series { id: string; name: string; is_sample: boolean }
export interface Lesson { id: string; number: number; title: string }
export interface Topic { id: string; title: string; orientation: 'chung' | 'ict' | 'cs'; is_sample: boolean; lessons: Lesson[] }
export type Table = 'curriculum_topics' | 'lessons'

function check<T>({ data, error }: { data: T; error: { code: string; message: string } | null }) {
  if (error) throw new Error(error.code === '23503' ? 'Chủ đề còn bài giảng nên không xóa được.' : error.message)
  return data
}

export const listSeries = async () =>
  check(await supabase!.from('textbook_series').select('id, name, is_sample').order('name')) as Series[]

export const listTopics = async (grade: number) =>
  check(await supabase!.from('curriculum_topics')
    .select('id, title, orientation, is_sample, lessons(id, number, title)')
    .eq('grade', grade).order('position').order('created_at')
    .order('number', { referencedTable: 'lessons' })) as Topic[]

export const duplicateLesson = async (id: string) => { check(await supabase!.rpc('duplicate_lesson', { source_id: id })) }
export const createRow = async (table: Table, row: object) => { check(await supabase!.from(table).insert(row)) }
export const renameRow = async (table: Table, id: string, title: string) => {
  check(await supabase!.from(table).update({ title }).eq('id', id).select('id').single())
}
export const deleteRow = async (table: Table, id: string) => {
  check(await supabase!.from(table).delete().eq('id', id).select('id').single())
}
