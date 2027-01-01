import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import type { Question } from '@/features/activities/utils/activity'
import { signedUrl } from '@/features/media-library/services/media'
import { supabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils/cn'
import type { Player, Response } from '../services/sessions'
import { CHOICES } from './choices'

export function QuestionImage({ id }: { id?: string | null }) {
  const url = useQuery({
    queryKey: ['media', 'question', id], enabled: !!id, staleTime: 3_600_000,
    queryFn: async () => {
      const { data, error } = await supabase!.from('media_assets').select('storage_path').eq('id', id!).single()
      if (error) throw new Error(error.message)
      return signedUrl(data.storage_path as string, 7200)
    },
  })
  if (!id) return null
  if (url.isError) return <p className="text-sm">⚠ Không tải được ảnh của câu này.</p>
  return url.data ? <img src={url.data} alt="Ảnh minh họa câu hỏi" className="mx-auto max-h-[35dvh] max-w-full rounded-xl object-contain" /> : null
}

export function Timer({ left, total }: { left: number; total: number }) {
  const urgent = left <= 5
  const color = urgent ? '#e11d48' : 'var(--brand)'
  return (
    <div role="timer" aria-label={`Còn ${left} giây`} className={cn('mx-auto grid size-44 shrink-0 place-items-center rounded-full', urgent && 'motion-safe:animate-pulse')}
      style={{ background: `conic-gradient(${color} ${(left / total) * 360}deg, var(--line) 0)` }}>
      <div className="grid size-36 place-items-center rounded-full bg-bg text-7xl font-semibold tabular-nums" style={{ color: urgent ? color : undefined }}>{left}</div>
    </div>
  )
}

/** Biểu đồ cột: đáp án đúng viền sáng và có nhãn, đáp án sai mờ đi */
export function Stats({ question, counts, players }: { question: Question; counts: number[]; players: number }) {
  const max = Math.max(1, ...counts)
  const total = counts.reduce((a, b) => a + b, 0)
  return (
    <section aria-label="Đáp án và thống kê" className="mx-auto w-full max-w-5xl">
      <div className="flex items-stretch justify-center gap-4">
        {question.options.map((option, k) => {
          const right = question.correct === k
          const wrong = question.correct !== null && !right
          return (
            <div key={k} className={cn('flex min-w-0 flex-1 flex-col items-center gap-2 rounded-2xl border-4 p-3', right ? 'border-[#22c55e] bg-[#22c55e22]' : 'border-transparent', wrong && 'opacity-40')}>
              <p className="h-8 text-xl font-semibold">{right && '✓ ĐÁP ÁN ĐÚNG'}</p>
              <div className="flex h-[25dvh] w-full flex-col items-center justify-end">
                <strong className="text-3xl">{counts[k]}</strong>
                <span className="text-sm">{total ? Math.round((counts[k] / total) * 100) : 0}%</span>
                <div className={cn('w-full max-w-28 rounded-t-lg', CHOICES[k].color)} style={{ height: `${(counts[k] / max) * 75}%`, minHeight: 6 }} />
              </div>
              <div className={cn('flex w-full items-center justify-center gap-2 rounded-lg p-3 text-xl text-white', CHOICES[k].color)}>
                <span aria-hidden>{CHOICES[k].shape}</span><span className="min-w-0 break-words">{option}</span>
              </div>
            </div>
          )
        })}
      </div>
      <p className="mt-2 text-muted">{Math.max(0, players - total)} người chưa trả lời</p>
    </section>
  )
}

/** Tên người vừa trả lời trượt vào từ bên phải, tối đa 3, tự mờ. Không lộ đáp án đã chọn. */
export function AnswerToasts({ players, responses, index, onNew }: { players: Player[]; responses: Response[]; index: number; onNew: () => void }) {
  const seen = useRef(new Set<string>())
  const [items, setItems] = useState<Player[]>([])
  useEffect(() => {
    const fresh = responses.filter((r) => r.question_index === index && !seen.current.has(r.participant_id))
    if (fresh.length === 0) return
    fresh.forEach((r) => seen.current.add(r.participant_id))
    const names = fresh.flatMap((r) => players.find((p) => p.id === r.participant_id) ?? [])
    setItems((list) => [...list, ...names].slice(-3))
    onNew()
  }, [responses, players, index, onNew])
  return (
    <ul aria-live="polite" className="pointer-events-none fixed top-20 right-4 z-10 space-y-2 overflow-hidden text-lg">
      {items.map((p) => <li key={p.id} className="toast rounded-xl border border-line bg-surface px-4 py-2 shadow-lg">✓ {p.nickname} đã trả lời</li>)}
    </ul>
  )
}
