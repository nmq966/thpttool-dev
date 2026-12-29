import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { queryClient } from '@/lib/query/client'
import { supabase } from '@/lib/supabase/client'

/** undefined: đang kiểm tra, null: chưa đăng nhập */
export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'SIGNED_OUT') queryClient.clear()
      setSession(next)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}
