import { supabaseKey, supabaseUrl } from '@/lib/supabase/client'

export async function checkConnection(signal?: AbortSignal) {
  const res = await fetch(`${supabaseUrl}/auth/v1/health`, { headers: { apikey: supabaseKey! }, signal })
  if (!res.ok) throw new Error(`Supabase trả về mã ${res.status}`)
  return true
}
