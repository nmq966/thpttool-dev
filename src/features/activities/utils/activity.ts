export const QUESTION_TYPES = { mcq: 'Trắc nghiệm', truefalse: 'Đúng/Sai', poll: 'Bình chọn', wordcloud: 'Word cloud' }
export type QuestionType = keyof typeof QUESTION_TYPES
export interface Question { id: string; type: QuestionType; prompt: string; options: string[]; correct: number | null; seconds: number; image?: string | null }

export function newQuestion(type: QuestionType = 'mcq'): Question {
  const options = type === 'truefalse' ? ['Đúng', 'Sai'] : type === 'wordcloud' ? [] : ['', '']
  return { id: crypto.randomUUID(), type, prompt: '', options, correct: type === 'mcq' || type === 'truefalse' ? 0 : null, seconds: 20 }
}

export function validate(title: string, questions: Question[]): string | null {
  if (!title.trim()) return 'Chưa đặt tên hoạt động.'
  if (questions.length === 0) return 'Cần ít nhất một câu hỏi.'
  for (const [i, q] of questions.entries()) {
    const at = `Câu ${i + 1}:`
    if (!q.prompt.trim()) return `${at} chưa có nội dung.`
    if (q.type === 'wordcloud') continue
    if (q.options.length < 2 || q.options.length > 4) return `${at} cần 2 đến 4 lựa chọn.`
    if (q.options.some((o) => !o.trim())) return `${at} có lựa chọn đang trống.`
    if (q.type !== 'poll' && (q.correct === null || !q.options[q.correct])) return `${at} chưa chọn đáp án đúng.`
  }
  return null
}
