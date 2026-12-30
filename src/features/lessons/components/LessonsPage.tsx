import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useThemes } from '@/features/themes/useThemes'
import { useSeries, useTopics } from '../hooks/useLessons'
import { AddForm } from './AddForm'
import { field, Row } from './Row'

const ORIENTATION = { chung: 'Chung', ict: 'Tin học ứng dụng', cs: 'Khoa học máy tính' }
const text = (name: string, label: string) =>
  <input className={`${field} flex-1`} name={name} aria-label={label} placeholder={label} required pattern=".*\S.*" maxLength={200} />

export function LessonsPage() {
  const [grade, setGrade] = useState(10)
  const themes = useThemes()
  const series = useSeries()
  const topics = useTopics(grade)
  const error = series.error ?? topics.error

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <h1 className="text-2xl font-semibold">Bài giảng</h1>
      <label className="text-sm">Khối <select className={field} value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
        {[10, 11, 12].map((g) => <option key={g} value={g}>{g}</option>)}
      </select></label>

      {error ? (
        <Card role="alert">
          <p className="mb-3">⚠ Không tải được dữ liệu: {error.message}</p>
          <Button onClick={() => { void series.refetch(); void topics.refetch() }}>Thử lại</Button>
        </Card>
      ) : !series.data || !topics.data ? (
        <p className="text-muted">Đang tải…</p>
      ) : (
        <>
          {topics.data.length === 0 && <p className="text-muted">Chưa có chủ đề nào cho khối {grade}.</p>}
          {topics.data.map((t) => (
            <Card key={t.id}>
              <div className="font-semibold">
                <Row table="curriculum_topics" id={t.id} title={t.title} label={t.title} />
              </div>
              <p className="text-sm text-muted">{ORIENTATION[t.orientation]}{t.is_sample && ' · Mẫu'}</p>
              <ul className="mt-2">
                {t.lessons.map((l) => <li key={l.id}><Row table="lessons" id={l.id} title={l.title} label={<Link to={`/lessons/${l.id}`} className="underline">Bài {l.number}. {l.title}</Link>} /></li>)}
              </ul>
              {t.lessons.length === 0 && <p className="text-sm text-muted">Chưa có bài.</p>}
              <AddForm table="lessons" label="Thêm bài" toRow={(d) => ({ topic_id: t.id, theme_id: d.get('theme') || null, number: Number(d.get('number')), title: String(d.get('title')).trim() })}>
                <input className={`${field} w-24`} name="number" type="number" min={1} aria-label="Số bài" placeholder="Số bài" required />
                {text('title', 'Tên bài')}
                <select className={field} name="theme" aria-label="Theme của bài">
                  <option value="">Theme mặc định</option>
                  {themes.data?.map((th) => <option key={th.id} value={th.id}>{th.name}</option>)}
                </select>
              </AddForm>
            </Card>
          ))}
          <Card>
            <h2 className="font-semibold">Thêm chủ đề khối {grade}</h2>
            {series.data.length === 0 ? <p className="mt-2 text-sm text-muted">Chưa có bộ sách. Chạy supabase/seed_sample.sql trước.</p> : (
              <AddForm table="curriculum_topics" label="Thêm chủ đề" toRow={(d) => ({ grade, series_id: d.get('series'), orientation: d.get('orientation'), title: String(d.get('title')).trim() })}>
                <select className={field} name="series" aria-label="Bộ sách">{series.data.map((s) => <option key={s.id} value={s.id}>{s.name}{s.is_sample && ' (Mẫu)'}</option>)}</select>
                <select className={field} name="orientation" aria-label="Định hướng">{Object.entries(ORIENTATION).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
                {text('title', 'Tên chủ đề')}
              </AddForm>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
