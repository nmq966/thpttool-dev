import type { Player, Response } from '../services/sessions'

export function ranking(players: Player[], responses: Response[]) {
  const totals = new Map<string, number>()
  for (const r of responses) totals.set(r.participant_id, (totals.get(r.participant_id) ?? 0) + r.score)
  return players.map((p) => ({ ...p, score: totals.get(p.id) ?? 0 })).sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname))
}
export const tally = (responses: Response[], index: number, options: number) =>
  Array.from({ length: options }, (_, k) => responses.filter((r) => r.question_index === index && r.answer === k).length)
