import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils/cn'
import { supabase } from '@/lib/supabase/client'
import { joinSession, openChannel, playerState, submitAnswer } from '../services/sessions'
import { CHOICES } from './choices'

const KEY = 'thpttool-player'
const field = 'min-h-12 w-full rounded-lg border border-line bg-surface px-4 text-center text-xl'
type Seat = { token: string; session_id: string; code: string }

function load(): Seat | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Seat | null } catch { return null }
}

export function Component() {
  const fromUrl = useParams().code ?? ''
  const [seat, setSeat] = useState(() => { const s = load(); return s && (!fromUrl || s.code === fromUrl) ? s : null })
  const enter = useMutation({
    mutationFn: async (v: { code: string; name: string }) => ({ ...(await joinSession(v.code, v.name)), code: v.code }),
    onSuccess: (next) => { setSeat(next); try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* không lưu được thì thôi */ } },
  })
  const leave = () => { setSeat(null); try { localStorage.removeItem(KEY) } catch { /* bỏ qua */ } }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    enter.mutate({ code: String(data.get('code')).trim(), name: String(data.get('name')) })
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-5 text-center">
      {!supabase ? <p>Hệ thống chưa được cấu hình.</p> : seat ? <Play seat={seat} onLeave={leave} /> : (
        <form onSubmit={submit} className="space-y-3">
          <h1 className="text-2xl font-semibold">Vào phòng</h1>
          <input className={field} name="code" aria-label="Mã phòng" placeholder="Mã phòng 6 số" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} defaultValue={fromUrl} required />
          <input className={field} name="name" aria-label="Biệt danh" placeholder="Biệt danh" minLength={2} maxLength={20} required />
          {enter.isError && <p role="alert">⚠ {enter.error.message}</p>}
          <Button type="submit" className="min-h-12 w-full text-lg" disabled={enter.isPending}>{enter.isPending ? 'Đang vào…' : 'Tham gia'}</Button>
        </form>
      )}
    </main>
  )
}

function Play({ seat, onLeave }: { seat: Seat; onLeave: () => void }) {
  const state = useQuery({ queryKey: ['player', seat.token], queryFn: () => playerState(seat.token), refetchInterval: 5000, gcTime: 0 })
  const { refetch } = state
  useEffect(() => openChannel(seat.session_id, () => void refetch()).close, [seat.session_id, refetch])
  const send = useMutation({ mutationFn: (v: { index: number; k: number }) => submitAnswer(seat.token, v.index, v.k), onSettled: () => refetch() })

  const s = state.data
  if (s === null) return <><p className="text-xl">Phòng đã đóng hoặc bạn đã được mời ra.</p><Button onClick={onLeave}>Vào phòng khác</Button></>
  if (!s) return <p role="status">{state.isError ? '⚠ Mất kết nối. Đang thử lại…' : 'Đang kết nối…'}</p>

  const sent = s.answered || (send.isSuccess && send.variables.index === s.index)
  return (
    <>
      <p className="text-muted">{s.nickname}</p>
      {state.isError && <p role="status">⚠ Mất kết nối. Đang thử lại…</p>}
      {s.status === 'lobby' && <p className="text-2xl">Đã vào phòng. Chờ thầy cô bắt đầu.</p>}
      {s.status === 'paused' && <p className="text-2xl">Tạm dừng…</p>}
      {s.status === 'open' && s.question && (sent ? <p className="text-2xl" role="status">✓ Đã nhận câu trả lời</p> : (
        <>
          <h1 className="text-xl font-semibold whitespace-pre-wrap">{s.question.prompt}</h1>
          <div className="grid grid-cols-2 gap-3">
            {s.question.options.map((option, k) => (
              <button key={k} type="button" disabled={send.isPending} onClick={() => send.mutate({ index: s.index, k })}
                className={cn('flex min-h-40 min-w-0 flex-col items-center justify-center gap-2 rounded-xl p-3 text-lg text-white disabled:opacity-50', CHOICES[k].color)}>
                <span aria-hidden className="text-5xl">{CHOICES[k].shape}</span><span className="w-full break-words">{option}</span>
              </button>
            ))}
          </div>
          {send.isError && <p role="alert">⚠ {send.error.message}</p>}
        </>
      ))}
      {(s.status === 'closed' || s.status === 'revealed') && <p className="text-2xl">Hãy nhìn lên màn hình lớp.</p>}
      {s.status === 'ended' && <><p className="text-2xl">Hoạt động đã kết thúc. Cảm ơn bạn!</p><Button onClick={onLeave}>Vào phòng khác</Button></>}
    </>
  )
}
