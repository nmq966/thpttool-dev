import { createClient } from '@supabase/supabase-js'

export const supabaseUrl: string | undefined = import.meta.env.VITE_SUPABASE_URL
export const supabaseKey: string | undefined = import.meta.env.VITE_SUPABASE_ANON_KEY
/** null khi chưa cấu hình biến môi trường */
export const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null
