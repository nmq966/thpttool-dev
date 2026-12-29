import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { listSeries, listTopics } from '../services/lessons'

export const useSeries = () => useQuery({ queryKey: ['lessons', 'series'], queryFn: listSeries })
export const useTopics = (grade: number) => useQuery({ queryKey: ['lessons', 'topics', grade], queryFn: () => listTopics(grade) })

export function useLessonMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (run: () => Promise<void>) => run(),
    onSuccess: () => client.invalidateQueries({ queryKey: ['lessons'] }),
  })
}
