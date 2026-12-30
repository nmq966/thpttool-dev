import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase/client'

export interface ThemeRow { id: string; name: string; is_builtin: boolean; tokens: unknown; background_asset_id: string | null }

export const useThemes = () => useQuery({
  queryKey: ['themes'],
  queryFn: async () => {
    const { data, error } = await supabase!.from('themes').select('id, name, is_builtin, tokens, background_asset_id').order('name')
    if (error) throw new Error(error.message)
    return data as ThemeRow[]
  },
})
