import { supabase } from '@/lib/supabase/client'
import type { Question } from '../utils/activity'

export interface Activity { id: string; title: string; config: { questions: Question[] } }

function check<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message)
  return data
}
export const listActivities = async () => check(await supabase!.from('activities').select('id, title, config').order('updated_at', { ascending: false })) as Activity[]
export async function saveActivity({ id, title, config }: Omit<Activity, 'id'> & { id?: string }) {
  const table = supabase!.from('activities')
  const row = { title: title.trim(), config }
  check(await (id ? table.update(row).eq('id', id) : table.insert(row)).select('id').single())
}
export const deleteActivity = async (id: string) => { check(await supabase!.from('activities').delete().eq('id', id).select('id').single()) }
