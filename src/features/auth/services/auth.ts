import { supabase } from '@/lib/supabase/client'

export const toMessage = (code: string | undefined, fallback: string) =>
  code === 'invalid_credentials' ? 'Email hoặc mật khẩu không đúng.' : `Không thực hiện được: ${fallback}`

export async function signIn(email: string, password: string) {
  const { error } = await supabase!.auth.signInWithPassword({ email, password })
  if (error) throw new Error(toMessage(error.code, error.message))
}

export async function signOut() {
  const { error } = await supabase!.auth.signOut({ scope: 'local' })
  if (error) throw new Error(toMessage(error.code, error.message))
}
