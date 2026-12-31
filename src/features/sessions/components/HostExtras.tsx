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

export function Stats({ question, counts, players }: { question: Question; counts: number[]; players: number }) {
  const max = Math.max(1, ...counts)
  const total = counts.reduce((a, b) => a + b, 0)
  return (
    <section aria-label="Thống kê câu trả lời" className="mx-auto w-full max-w-4xl space-y-3">
      {question.options.map((option, k) => (
        <div key={k} className={cn('flex items-center gap-3 text-left text-xl', question.correct !== null && question.correct !== k && 'opacity-50')}>
          <span aria-hidden className={cn('grid size-12 shrink-0 place-items-center rounded-lg text-white', CHOICES[k].color)}>{CHOICES[k].shape}</span>
          <div className="min-w-0 flex-1">
            <p className="break-words">{question.correct === k && '✓ '}{option}</p>
            <div className={cn('h-4 rounded', CHOICES[k].color)} style={{ width: `${(counts[k] / max) * 100}%`, minWidth: 4 }} />
          </div>
          <strong className="w-32 text-right">{counts[k]} người · {total ? Math.round((counts[k] / total) * 100) : 0}%</strong>
        </div>
      ))}
      <p className="text-muted">{Math.max(0, players - total)} người chưa trả lời</p>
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
