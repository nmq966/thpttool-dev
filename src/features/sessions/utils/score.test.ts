import { describe, expect, it } from 'vitest'
import { ranking, tally } from './score'

const r = (participant_id: string, question_index: number, answer: number, score: number) => ({ participant_id, question_index, answer, score })

describe('bảng điểm', () => {
  const data = [r('a', 0, 1, 600), r('b', 0, 0, 0), r('a', 1, 0, 0), r('b', 1, 1, 900)]
  it('cộng điểm và xếp hạng', () => {
    expect(ranking([{ id: 'a', nickname: 'An' }, { id: 'b', nickname: 'Bi' }], data).map((p) => [p.nickname, p.score])).toEqual([['Bi', 900], ['An', 600]])
  })
  it('đếm lựa chọn theo câu', () => expect(tally(data, 0, 3)).toEqual([1, 1, 0]))
})
