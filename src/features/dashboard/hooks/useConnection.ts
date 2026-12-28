import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase/client'
import { checkConnection } from '../services/connection'

export const useConnection = () =>
  useQuery({ queryKey: ['dashboard', 'connection'], queryFn: ({ signal }) => checkConnection(signal), enabled: supabase !== null })
