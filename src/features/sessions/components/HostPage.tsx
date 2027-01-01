import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import QRCode from 'qrcode'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils/cn'
import { control, getRoom, openChannel, removePlayer } from '../services/sessions'
import { ranking, tally } from '../utils/score'
import { CHOICES } from './choices'
import { AnswerToasts, QuestionImage, Stats, Timer } from './HostExtras'
import { playSound } from './sound'
import { useAutoStep } from './useAutoStep'
import { useCountdown } from './useCountdown'

export function HostPage() {
  const id = useParams().sessionId!
  const back = useSearchParams()[0].get('back') ?? '/activities'
  const navigate = useNavigate()
  const client = useQueryClient()
  const session = useQuery({ queryKey: ['session', id], queryFn: () => control(id, 'state'), refetchOnWindowFocus: false, gcTime: 0 })
  const room = useQuery({ queryKey: ['session', id, 'room'], queryFn: () => getRoom(id), refetchInterval: 1500, gcTime: 0 })
  const channel = useRef<ReturnType<typeof openChannel>>(undefined)
  const act = useMutation({
    mutationFn: (action: string) => control(id, action),
    onSuccess: (next) => { client.setQueryData(['session', id], next); channel.current?.ping() },
  })
  const [boardAt, setBoardAt] = useState<number>()
  const [queued, setQueued] = useState<{ action: string; title: string; n: number }>()
  const [auto, setAuto] = useState(true)
  const [frozen, setFrozen] = useState(false)
  const [muted, setMuted] = useState(false)
  const [qr, setQr] = useState('')
  const s = session.data
  const joinUrl = s ? `${location.origin}${import.meta.env.BASE_URL}#/join/${s.code}` : ''
  const stamp = act.data ? act.submittedAt : session.dataUpdatedAt
  const left = useCountdown(s?.seconds_left ?? 0, s?.status === 'open', stamp)

  useEffect(() => {
    channel.current = openChannel(id)
    return () => channel.current?.close()
  }, [id])
  useEffect(() => { if (joinUrl) void QRCode.toDataURL(joinUrl, { width: 480, margin: 1 }).then(setQr) }, [joinUrl])

  const players = room.data?.players ?? []
  const responses = room.data?.responses ?? []
  const answered = responses.filter((r) => r.question_index === s?.index).length
  // Hết giờ hoặc mọi người đã trả lời thì đóng câu; công bố vẫn do giáo viên bấm
  const shouldClose = s?.status === 'open' && !queued && !act.isPending && !act.isError && (left <= 0 || (players.length > 0 && answered >= players.length))
  const { mutate } = act
  useEffect(() => { if (shouldClose) mutate('close') }, [shouldClose, mutate])

  const status = s?.status
  const index = s?.index
  const isLast = !!s && s.index + 1 >= s.snapshot.questions.length
  const board = boardAt !== undefined && boardAt === index
  // Các thao tác làm đổi câu đều báo trước 3 giây, để cả lớp kịp chuẩn bị
  const queue = (action: string) => {
    const nextTitle = `Chuẩn bị câu ${(index ?? 0) + 2}`
    const title = action === 'start' ? 'Chuẩn bị câu 1' : action === 'end' ? 'Chuẩn bị vinh danh' : action === 'close' ? 'Sắp hết giờ, chốt đáp án!'
      : action === 'skip' ? `Bỏ qua câu này. ${isLast ? 'Chuẩn bị vinh danh' : nextTitle}` : nextTitle
    setFrozen(false)
    setQueued((q) => ({ action, title, n: (q?.n ?? 0) + 1 }))
  }
  const step = act.isError ? null
    : queued ? { key: `queue-${queued.n}-${queued.action}`, seconds: 3, label: queued.title, run: () => mutate(queued.action, { onSettled: () => setQueued(undefined) }) }
    : !auto || act.isPending ? null
    : status === 'closed' ? { key: `reveal-${index}`, seconds: 3, label: 'Công bố đáp án sau', run: () => mutate('reveal') }
    : status === 'revealed' && !board ? { key: `stats-${index}`, seconds: 8, label: 'Bảng xếp hạng sau', run: () => setBoardAt(index) }
    : status === 'revealed' ? { key: `board-${index}`, seconds: 6, label: isLast ? 'Vinh danh sau' : 'Câu tiếp theo sau', run: () => queue(isLast ? 'end' : 'next') }
    : null
  const stepLeft = useAutoStep(step?.key ?? null, step?.seconds ?? 0, frozen, () => step?.run())

  const sound = (name: Parameters<typeof playSound>[0]) => { if (!muted) playSound(name) }
  useEffect(() => { if (!muted && (status === 'revealed' || status === 'ended')) playSound(status === 'ended' ? 'win' : 'reveal') }, [status, index, muted])
  useEffect(() => { if (!muted && status === 'open' && left > 0 && left <= 5) playSound('tick') }, [left, status, muted])

  const error = session.error ?? room.error ?? act.error
  if (!s) return <main className="grid min-h-dvh place-content-center gap-3 p-8 text-center">{error ? <p role="alert">⚠ {error.message}</p> : <p>Đang mở phòng…</p>}</main>

  const q = s.snapshot.questions[s.index]
  const last = s.index + 1 >= s.snapshot.questions.length
  const counts = tally(responses, s.index, q.options.length)
  const top = ranking(players, responses)
  const leave = () => { if (s.status !== 'ended') act.mutate('end'); void navigate(back) }
  const button = (action: string, label: string) => <Button className="text-lg" disabled={act.isPending || !!queued} onClick={() => { setFrozen(false); if (['start', 'next', 'skip', 'close', 'end'].includes(action)) queue(action); else act.mutate(action) }}>{label}</Button>
  const list = (rows: typeof top) => (
    <ol className="mx-auto w-full max-w-md space-y-2 text-2xl">
      {rows.map((p, i) => <li key={p.id} className="flex justify-between rounded-lg bg-surface px-4 py-2"><span>{['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`} {p.nickname}</span><strong>{p.score}</strong></li>)}
    </ol>
  )

  return (
    <main className="flex min-h-dvh flex-col gap-5 p-5 text-center">
      <header className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <strong>{s.snapshot.title}</strong>
        <span>Mã phòng <strong className="text-xl tracking-widest">{s.code}</strong> · {players.length} người</span>
        <span className="flex gap-4">
          <button type="button" className="underline" aria-pressed={auto} onClick={() => setAuto((v) => !v)}>Tự chuyển: {auto ? 'Bật' : 'Tắt'}</button>
          <button type="button" className="underline" aria-pressed={muted} onClick={() => setMuted((v) => !v)}>Âm thanh: {muted ? 'Tắt' : 'Bật'}</button>
          <button type="button" className="underline" onClick={() => window.confirm('Đóng phòng này?') && leave()}>Thoát</button>
        </span>
      </header>
      {error && <p role="alert">⚠ {error.message} <button type="button" className="underline" onClick={() => { act.reset(); void session.refetch() }}>Thử lại</button></p>}

      {s.status === 'lobby' && (
        <>
          <div className="flex flex-wrap items-center justify-center gap-8">
            {qr && <img src={qr} alt={`Mã QR vào phòng ${s.code}`} className="w-72 max-w-full rounded-xl" />}
            <div><p className="text-xl">Quét QR, hoặc mở</p><p className="break-all text-lg text-brand">{location.host}{import.meta.env.BASE_URL}#/join</p><p className="text-7xl font-semibold tracking-widest">{s.code}</p></div>
          </div>
          <ul className="flex flex-wrap justify-center gap-2 text-xl">
            {players.map((p) => <li key={p.id}><button type="button" className="rounded-lg bg-surface px-3 py-1 hover:line-through" title="Bấm để mời ra" onClick={() => window.confirm(`Mời “${p.nickname}” ra khỏi phòng?`) && void removePlayer(p.id).then(() => room.refetch())}>{p.nickname}</button></li>)}
          </ul>
          <div><Button className="text-lg" disabled={act.isPending || players.length === 0} onClick={() => { sound('start'); queue('start') }}>Bắt đầu</Button></div>
        </>
      )}

      {['open', 'paused', 'closed', 'revealed'].includes(s.status) && !board && (
        <>
          <p className="text-sm text-muted">Câu {s.index + 1}/{s.snapshot.questions.length}</p>
          <h1 className="text-4xl font-semibold whitespace-pre-wrap">{q.prompt}</h1>
          <QuestionImage id={q.image} />
          {(s.status === 'open' || s.status === 'paused') && <Timer left={left} total={q.seconds} />}
          <p className="text-xl">{answered}/{players.length} đã trả lời</p>
          {s.status === 'revealed' ? <Stats question={q} counts={counts} players={players.length} /> : (
            <div className="mt-auto grid gap-3 md:grid-cols-2">
              {q.options.map((option, k) => (
                <div key={k} className={cn('flex items-center gap-3 rounded-xl p-5 text-left text-2xl text-white', CHOICES[k].color)}>
                  <span aria-hidden>{CHOICES[k].shape}</span><span className="flex-1">{option}</span>
                </div>
              ))}
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            {s.status === 'open' && <>{button('pause', 'Tạm dừng')}{button('close', 'Kết thúc câu')}</>}
            {s.status === 'paused' && <>{button('resume', 'Tiếp tục')}{button('close', 'Kết thúc câu')}</>}
            {s.status === 'closed' && button('reveal', 'Công bố đáp án')}
            {s.status === 'revealed' && <Button className="text-lg" onClick={() => setBoardAt(s.index)}>Bảng xếp hạng</Button>}
            {s.status === 'revealed' && auto && <Button className="text-lg" onClick={() => setFrozen((v) => !v)}>{frozen ? 'Tiếp tục' : 'Tạm dừng'}</Button>}
            {button('skip', 'Bỏ qua câu')}
          </div>
          {s.status === 'open' && <AnswerToasts key={s.index} players={players} responses={responses} index={s.index} onNew={() => sound('answer')} />}
        </>
      )}

      {s.status === 'revealed' && board && (
        <>
          <h1 className="text-3xl font-semibold">Top 5</h1>
          {list(top.slice(0, 5))}
          <div className="flex justify-center gap-3">
            {last ? button('end', 'Vinh danh') : button('next', 'Câu tiếp theo')}
            {auto && <Button className="text-lg" onClick={() => setFrozen((v) => !v)}>{frozen ? 'Tiếp tục' : 'Tạm dừng'}</Button>}
          </div>
        </>
      )}

      {s.status === 'ended' && (
        <>
          <h1 className="text-4xl font-semibold">🏆 Vinh danh</h1>
          {list(top.slice(0, 3))}
          <div><Button onClick={leave}>Quay lại</Button></div>
        </>
      )}
      {!queued && step && s.status !== 'open' && (
        <p role="status" className="text-2xl">{step.label} <strong className="text-4xl tabular-nums text-brand">{stepLeft}</strong>{frozen && ' (đang tạm dừng)'}</p>
      )}
      {queued && (
        <div role="status" className="fixed inset-0 z-20 flex flex-col items-center justify-center gap-6 bg-bg p-8">
          <p className="text-4xl font-semibold">{queued.title}</p>
          <p className="text-[10rem] leading-none font-semibold tabular-nums text-brand">{Math.max(stepLeft, 1)}</p>
          {act.isError ? <p role="alert">⚠ {act.error.message}</p> : null}
          <button type="button" className="text-lg underline" disabled={act.isPending} onClick={() => { act.reset(); setQueued(undefined); setFrozen(true) }}>Hủy</button>
        </div>
      )}
    </main>
  )
}
