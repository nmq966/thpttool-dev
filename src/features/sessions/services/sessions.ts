import { supabase } from '@/lib/supabase/client'
import type { Question } from '@/features/activities/utils/activity'

export type Status = 'lobby' | 'open' | 'paused' | 'closed' | 'revealed' | 'ended'
export interface HostState { code: string; status: Status; index: number; seconds_left: number; snapshot: { title: string; questions: Question[] } }
export interface PlayerState { nickname: string; status: Status; index: number; answered: boolean; seconds_left: number; question: { prompt: string; options: string[] } | null }
export interface Player { id: string; nickname: string }
export interface Response { participant_id: string; question_index: number; answer: number; score: number }

function check<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message)
  return data
}

export async function createSession(title: string, questions: Question[]) {
  const playable = questions.filter((q) => q.type !== 'wordcloud')
  if (playable.length === 0) throw new Error('Hoạt động chỉ có word cloud, chưa chơi được (sẽ có ở đợt 5c).')
  return check(await supabase!.rpc('create_session', { p_snapshot: { title, questions: playable } })) as string
}
export const control = async (id: string, action: string) => check(await supabase!.rpc('control_session', { p_id: id, p_action: action })) as HostState
export async function getRoom(id: string) {
  const [players, responses] = await Promise.all([
    supabase!.from('session_participants').select('id, nickname').eq('session_id', id).order('created_at'),
    supabase!.from('participant_responses').select('participant_id, question_index, answer, score').eq('session_id', id).limit(5000),
  ])
  return { players: check(players) as Player[], responses: check(responses) as Response[] }
}
export const removePlayer = async (id: string) => { check(await supabase!.from('session_participants').delete().eq('id', id)) }

export const joinSession = async (code: string, nickname: string) =>
  check(await supabase!.rpc('join_session', { p_code: code, p_nickname: nickname })) as { token: string; session_id: string }
export const playerState = async (token: string) => check(await supabase!.rpc('get_session_state', { p_token: token })) as PlayerState | null
export const submitAnswer = async (token: string, index: number, answer: number) => {
  if (!check(await supabase!.rpc('submit_answer', { p_token: token, p_index: index, p_answer: answer }))) throw new Error('Không nhận được: đã hết giờ.')
}

/** Kênh công khai chỉ mang tín hiệu "có thay đổi", không chứa dữ liệu */
export function openChannel(id: string, onChange?: () => void) {
  const channel = supabase!.channel(`session:${id}`)
  if (onChange) channel.on('broadcast', { event: 'changed' }, onChange)
  channel.subscribe((status) => { if (status === 'SUBSCRIBED') onChange?.() })
  return { ping: () => void channel.send({ type: 'broadcast', event: 'changed', payload: {} }), close: () => void supabase!.removeChannel(channel) }
}
