import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useBlocker } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ImagePicker } from './ImagePicker'
import { saveActivity, type Activity } from '../services/activities'
import { newQuestion, QUESTION_TYPES, validate, type Question, type QuestionType } from '../utils/activity'

const field = 'min-h-10 rounded-lg border border-line bg-bg px-3 text-sm'

export function Editor({ activity, onClose }: { activity?: Activity; onClose: () => void }) {
  const client = useQueryClient()
  const [title, setTitle] = useState(activity?.title ?? '')
  const [questions, setQuestions] = useState<Question[]>(activity?.config.questions ?? [newQuestion()])
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  const blocker = useBlocker(dirty)
  const save = useMutation({
    mutationFn: () => saveActivity({ id: activity?.id, title, config: { questions } }),
    onSuccess: async () => { setDirty(false); await client.invalidateQueries({ queryKey: ['activities'] }); onClose() },
  })
  const update = (next: Question[]) => { setQuestions(next); setDirty(true) }
  const patch = (i: number, p: Partial<Question>) => update(questions.map((q, j) => (j === i ? { ...q, ...p } : q)))

  return (
    <div className="space-y-3">
      {blocker.state === 'blocked' && (
        <Card role="alert"><p className="mb-2">Hoạt động chưa lưu.</p>
          <div className="flex gap-3"><Button onClick={() => blocker.reset()}>Ở lại</Button><button type="button" className="underline" onClick={() => blocker.proceed()}>Bỏ thay đổi</button></div>
        </Card>
      )}
      <input className={`${field} w-full`} aria-label="Tên hoạt động" placeholder="Tên hoạt động" maxLength={200} value={title} onChange={(e) => { setTitle(e.target.value); setDirty(true) }} />
      {questions.map((q, i) => (
        <Card key={q.id} className="space-y-2 p-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <strong className="mr-auto">Câu {i + 1}</strong>
            <select className={field} aria-label="Loại câu hỏi" value={q.type}
              onChange={(e) => patch(i, { ...newQuestion(e.target.value as QuestionType), id: q.id, image: q.image, prompt: q.prompt, seconds: q.seconds })}>
              {Object.entries(QUESTION_TYPES).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
            <select className={field} aria-label="Thời gian" value={q.seconds} onChange={(e) => patch(i, { seconds: Number(e.target.value) })}>
              {[10, 20, 30, 60, 90].map((s) => <option key={s} value={s}>{s} giây</option>)}
            </select>
            <button type="button" className="underline disabled:opacity-40" disabled={questions.length === 1} onClick={() => update(questions.filter((_, j) => j !== i))}>Xóa câu</button>
          </div>
          <textarea className={`${field} w-full py-2`} aria-label="Nội dung câu hỏi" placeholder="Nội dung câu hỏi" maxLength={500} value={q.prompt} onChange={(e) => patch(i, { prompt: e.target.value })} />
          <ImagePicker value={q.image} onChange={(image) => patch(i, { image })} />
          {q.options.map((option, k) => (
            <div key={k} className="flex items-center gap-2">
              {q.correct !== null && <input type="radio" name={q.id} aria-label={`Đáp án đúng: lựa chọn ${k + 1}`} checked={q.correct === k} onChange={() => patch(i, { correct: k })} />}
              <input className={`${field} flex-1`} aria-label={`Lựa chọn ${k + 1}`} placeholder={`Lựa chọn ${k + 1}`} maxLength={200} readOnly={q.type === 'truefalse'} value={option}
                onChange={(e) => patch(i, { options: q.options.map((o, j) => (j === k ? e.target.value : o)) })} />
              {q.type !== 'truefalse' && q.options.length > 2 && (
                <button type="button" aria-label={`Xóa lựa chọn ${k + 1}`} onClick={() => patch(i, { options: q.options.filter((_, j) => j !== k), correct: q.correct === null ? null : 0 })}>✕</button>
              )}
            </div>
          ))}
          {(q.type === 'mcq' || q.type === 'poll') && q.options.length < 4 && <button type="button" className="text-sm text-brand underline" onClick={() => patch(i, { options: [...q.options, ''] })}>+ Lựa chọn</button>}
        </Card>
      ))}
      {(error || save.error) && <p role="alert" className="text-sm">⚠ {error || save.error?.message}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => update([...questions, newQuestion()])}>+ Câu hỏi</Button>
        <Button disabled={save.isPending} onClick={() => { const invalid = validate(title, questions); setError(invalid ?? ''); if (!invalid) save.mutate() }}>{save.isPending ? 'Đang lưu…' : 'Lưu hoạt động'}</Button>
        <button type="button" className="text-sm underline" onClick={() => (!dirty || window.confirm('Bỏ thay đổi chưa lưu?')) && onClose()}>Đóng</button>
      </div>
    </div>
  )
}
