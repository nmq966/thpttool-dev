import { useMutation } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { supabase } from '@/lib/supabase/client'
import { signIn } from '../services/auth'

const field = 'mt-1 block min-h-11 w-full rounded-lg border border-line bg-bg px-3'

export function LoginPage() {
  const login = useMutation({ mutationFn: (v: { email: string; password: string }) => signIn(v.email, v.password) })

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    login.mutate({ email: String(data.get('email')), password: String(data.get('password')) })
  }

  return (
    <main className="grid min-h-screen place-items-center p-5">
      <Card className="w-full max-w-sm">
        <h1 className="text-xl font-semibold">Đăng nhập giáo viên</h1>
        {!supabase ? (
          <p className="mt-3 text-sm text-muted">Chưa cấu hình Supabase. Kiểm tra biến môi trường.</p>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4">
            <label className="block text-sm">Email<input className={field} name="email" type="email" autoComplete="username" required /></label>
            <label className="block text-sm">Mật khẩu<input className={field} name="password" type="password" autoComplete="current-password" required /></label>
            {login.isError && <p role="alert" className="text-sm">⚠ {login.error.message}</p>}
            <Button type="submit" className="w-full" disabled={login.isPending}>{login.isPending ? 'Đang đăng nhập…' : 'Đăng nhập'}</Button>
          </form>
        )}
      </Card>
    </main>
  )
}
